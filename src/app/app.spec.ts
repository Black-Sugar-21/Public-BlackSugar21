import { ANDROID_REQUEST_URL, ANDROID_SITE_MODE } from './pages/android/android-mode';
import { TranslationService } from './translation.service';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { FirebaseService } from './firebase.service';
import { ANALYTICS_ID, AnalyticsService } from './analytics.service';
import { closeBanner } from './analytics/consent-banner';
import { gsap } from 'gsap';

/** Sin red: la descarga del SDK nunca termina, así la prueba no inicializa Firebase de verdad. */
class OfflineFirebase extends FirebaseService {
  protected override loadCore(): Promise<never> { return new Promise<never>(() => {}); }
}

if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: any) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: FirebaseService, useClass: OfflineFirebase }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Your Personal AI Coach.');
  });

  it('portada «Salgo hoy»: con el interruptor encendido reemplaza el hero y deja un solo h1', async () => {
    const fixture = TestBed.createComponent(App);
    (fixture.componentInstance as any).salgoHoy = true;
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-salgo-hoy-portada')).toBeTruthy();
    expect(el.querySelector('.hero-section')).toBeNull();
    expect(el.querySelectorAll('h1').length).toBe(1);
  });

  it('portada «Salgo hoy»: por defecto está apagada y se ve la portada actual', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-salgo-hoy-portada')).toBeNull();
    expect(el.querySelector('.hero-section')).toBeTruthy();
  });

  it('la tarjeta de la beta lleva el logo a la izquierda y el texto en dos líneas (plataforma y canal) en cada botón', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const btns = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.tfcard a.tfcard-cta'));
    expect(btns.length).toBeGreaterThan(0);
    for (const b of btns) {
      expect(b.firstElementChild?.tagName.toLowerCase()).toBe('svg');
      expect(b.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
      expect(b.querySelector('.tfcard-cta__txt strong')?.textContent?.trim()).toBeTruthy();
      expect(b.querySelector('.tfcard-cta__txt small')?.textContent?.trim()).toBeTruthy();
      expect(b.textContent).not.toMatch(/beta\.btn_/);
    }
  });

  it('Android por defecto («descarga»): los tres botones llevan a /android con «Descarga directa»', async () => {
    TestBed.inject(TranslationService).setLanguage('es');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const btns = Array.from(el.querySelectorAll<HTMLAnchorElement>('a[href="/android"]'));
    expect(btns.length).toBe(3);
    for (const b of btns) {
      expect(b.getAttribute('target')).toBeNull();
      expect(b.querySelector('small')?.textContent?.trim()).toBe('Descarga directa');
    }
    expect(el.querySelector(`a[href="${ANDROID_REQUEST_URL}"]`)).toBeNull();
  });

  it('Android con «solicitud»: los botones siguen en /android con «Versión de prueba»', async () => {
    TestBed.overrideProvider(ANDROID_SITE_MODE, { useValue: 'solicitud' });
    TestBed.inject(TranslationService).setLanguage('es');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('a[href="/android"]').length).toBe(3);
    expect(el.querySelector('.tfcard a[href="/android"] small')?.textContent?.trim()).toBe('Versión de prueba');
  });

  it('subpáginas: no dibujan la portada ni su h1 (un solo h1 por página)', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('h1').length).toBe(1);
    (fixture.componentInstance as any).currentUrl.set('/terms');
    fixture.detectChanges();
    expect(root.querySelectorAll('h1').length).toBe(0);
    expect(fixture.componentInstance.isHomeRoute()).toBe(false);
  });

  it('en /android el botón flotante del Coach no se dibuja (no tapa la descarga)', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance as any;
    app.currentUrl.set('/terms');
    expect(app.showCoachWidget()).toBe(true);
    app.currentUrl.set('/android');
    expect(app.showCoachWidget()).toBe(false);
  });

  it('portada: el menú superior lleva a secciones existentes y los enlaces legales quedan en el pie', async () => {
    TestBed.inject(TranslationService).setLanguage('es');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    for (const sel of ['.toolbar-nav a', '.mobile-menu a']) {
      const hrefs = Array.from(el.querySelectorAll<HTMLAnchorElement>(sel)).map((a) => a.getAttribute('href'));
      expect(hrefs).toEqual(['#how-it-works', '#coach', '#whatsnew', '#beta', '#faq']);
      for (const h of hrefs) expect(el.querySelector(h!), h!).not.toBeNull();
    }
    expect(el.querySelector('.toolbar-nav a[href="/terms"], .toolbar-nav a[href="/privacy"]')).toBeNull();
    const foot = Array.from(el.querySelectorAll('.footer-links a')).map((a) => a.getAttribute('href'));
    expect(foot).toEqual(expect.arrayContaining(['/terms', '/privacy', '/moderation-policy', '/features', '/safety-standards']));
  });

  it('portada: sin logo grande en el hero (queda en la barra y el pie) y un solo h1', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.hero-section img[src="logo-21.png"]')).toBeNull();
    expect(el.querySelectorAll('img[src="logo-21.png"]').length).toBe(2);
    expect(el.querySelectorAll('h1').length).toBe(1);
  });

  it('el botón del menú móvil es un botón real, anuncia su estado y se cierra con Escape', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const btn = el.querySelector('button.mobile-menu-btn') as HTMLButtonElement;
    const menu = el.querySelector('#mobile-menu') as HTMLElement;
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hasAttribute('inert')).toBe(true);
    btn.click(); fixture.detectChanges();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(menu.hasAttribute('inert')).toBe(false);
    el.querySelector('header')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  it('«Lo más reciente»: 3 destacadas + 12 en la lista compacta (sin perder ninguna), sin emojis y con la chapa traducida', async () => {
    const tr = TestBed.inject(TranslationService);
    tr.setLanguage('es');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.whatsnew-card').length).toBe(3);
    expect(el.querySelectorAll('.whatsnew-item').length).toBe(12);
    expect(el.querySelector('details.whatsnew-more')).not.toBeNull();
    const section = el.querySelector('#whatsnew')!;
    expect(section.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(section.querySelectorAll('ui-icon svg').length).toBe(15 + 1); // 15 novedades + la flecha del botón
    expect(section.querySelector('.whatsnew-new-badge')?.textContent?.trim()).toBe('Nuevo');
    tr.setLanguage('pt'); fixture.detectChanges();
    expect(section.querySelector('.whatsnew-new-badge')?.textContent?.trim()).toBe('Novo');
  });

  it('las insignias del hero y los iconos de la portada ya no son emojis', async () => {
    TestBed.inject(TranslationService).setLanguage('es');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.hero-trust')!.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    for (const sel of ['.trust-band', '.philosophy-grid', '.coach-features-list', '.features-grid']) {
      expect(el.querySelector(sel)!.textContent, sel).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('el pie traduce «Funciones» y «Seguridad infantil» en los 13 idiomas (en árabe ya no salen en inglés)', async () => {
    const tr = TestBed.inject(TranslationService);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const seen = new Set<string>();
    for (const code of ['es', 'en', 'pt', 'fr', 'de', 'it', 'zh', 'ja', 'ko', 'ru', 'ar', 'hi', 'tr'] as const) {
      tr.setLanguage(code); fixture.detectChanges();
      const links = Array.from(el.querySelectorAll('.footer-links a')).map((a) => a.textContent!.trim());
      const feat = links[4], safe = links[5];
      expect(feat && safe, code).toBeTruthy();
      if (code !== 'en') { expect(feat, code).not.toBe('Features'); expect(safe, code).not.toBe('Child Safety'); }
      if (['ar', 'ru', 'zh', 'ja', 'ko', 'hi'].includes(code)) expect(feat + safe, code).not.toMatch(/[A-Za-z]/);
      seen.add(feat);
    }
    expect(seen.size).toBeGreaterThan(8);
  });

  it('las etiquetas de sección comparten estilo y la chapa «Nuevo» no usa posiciones físicas (vale en RTL)', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const css = Array.from(document.querySelectorAll('style')).map((s) => s.textContent ?? '').join('\n');
    const badge = (css.match(/\.whatsnew-new-badge[^{]*\{[^}]*\}/g) ?? []).join('');
    expect(badge).not.toBe('');
    expect(badge).toContain('inset-inline-end');
    expect(badge).not.toMatch(/(^|[;{\s])right:/);
  });

  it('animaciones: cada entrada apunta a elementos que existen y dura como máximo 320 ms; con «reducir movimiento» no corre ninguna', async () => {
    (window as any).IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} };
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);
    const app = fixture.componentInstance as any;
    const from = vi.spyOn(gsap, 'from').mockReturnValue({} as any);
    const ctx = vi.spyOn(gsap, 'context').mockImplementation(((fn: () => void) => { fn(); return { revert() {} }; }) as any);
    const carousel = vi.spyOn(app, 'setupCarouselObserver').mockImplementation(() => {});
    app.initGsapAnimations();
    expect(from.mock.calls.length).toBeGreaterThan(10);
    for (const [targets, vars] of from.mock.calls as any[]) {
      expect(document.querySelectorAll(targets as string).length, String(targets)).toBeGreaterThan(0);
      expect((vars as any).duration, String(targets)).toBeLessThanOrEqual(0.32);
    }
    expect(carousel).toHaveBeenCalled();
    app.initGsapAnimations(); // segunda llamada: no repite
    expect(ctx).toHaveBeenCalledTimes(1);

    const app2 = TestBed.createComponent(App).componentInstance as any;
    from.mockClear();
    const mm = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as any);
    app2.initGsapAnimations();
    expect(from).not.toHaveBeenCalled();
    mm.mockRestore(); from.mockRestore(); ctx.mockRestore(); el.remove();
  });

  it('detecta la edad legal solo cuando Firebase está en reposo (diferido)', async () => {
    const fb = TestBed.inject(FirebaseService) as OfflineFirebase;
    let release!: () => void;
    vi.spyOn(fb, 'whenIdle').mockReturnValue(new Promise<void>((r) => (release = r)));
    const fixture = TestBed.createComponent(App);
    const spy = vi.spyOn(fixture.componentInstance as any, 'detectAndSetLegalAge').mockResolvedValue(undefined);
    fixture.componentInstance.ngOnInit();
    expect(spy).not.toHaveBeenCalled();
    release();
    await Promise.resolve();
    await Promise.resolve();
    expect(spy).toHaveBeenCalled();
  });
});

describe('App con la analítica encendida', () => {
  beforeEach(async () => {
    // Escuchas de otras pruebas que nunca vieron una interacción: se vacían antes de empezar (el aviso espera a la primera interacción).
    dispatchEvent(new Event('pointerdown'));
    await new Promise((r) => setTimeout(r, 150)); // los avisos que esas escuchas arman son asíncronos: se esperan antes de limpiar
    localStorage.clear(); document.body.querySelectorAll('[data-analytics-banner]').forEach((n) => n.remove()); closeBanner();
    delete (window as any).dataLayer;
    (window as any).IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} };
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: FirebaseService, useClass: OfflineFirebase }, { provide: ANALYTICS_ID, useValue: 'G-TEST123456' }],
    }).compileComponents();
  });
  afterEach(() => { closeBanner(); localStorage.clear(); });

  it('muestra el aviso (oscuro), el enlace «Preferencias de privacidad» del pie en el idioma activo y no manda nada sin aceptar', async () => {
    await Promise.all([import('./analytics/web-analytics'), import('./analytics/consent-banner'), import('./analytics-events')]);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(document.querySelector('[data-analytics-banner]')).toBeNull(); // no se pinta al cargar: espera a la primera interacción
    dispatchEvent(new Event('pointerdown'));
    await vi.waitFor(() => expect(document.querySelector('[data-analytics-banner]')).not.toBeNull(), { timeout: 3000 });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const btn = el.querySelector('.footer-prefs') as HTMLButtonElement;
    expect(btn.textContent).toContain((fixture.componentInstance as any).prefsLabel());
    closeBanner(); document.querySelectorAll('[data-analytics-banner]').forEach((n) => n.remove());
    btn.click();
    expect(document.querySelector('[data-analytics-banner]')).not.toBeNull();
    expect((window as any).dataLayer).toBeUndefined();
  }, 20000);

  it('cambiar de idioma se cuenta como language_change (solo el código del idioma)', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const spy = vi.spyOn(TestBed.inject(AnalyticsService), 'trackEvent');
    await (fixture.componentInstance as any).selectLanguage('en');
    expect(spy).toHaveBeenCalledWith('language_change', { language: 'en' });
  });
});
