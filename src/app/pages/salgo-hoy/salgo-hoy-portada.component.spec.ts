import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslationService, type Language } from '../../translation.service';
import { SALGO_HOY_TRANSLATIONS } from './salgo-hoy.i18n';
import { ANILLO_FINAL, ANILLO_LARGO, GARANTIAS, IDIOMAS_BODONI, LUCES, PASOS, SalgoHoyPortadaComponent } from './salgo-hoy-portada.component';

const IDIOMAS: Language[] = ['es', 'en', 'pt', 'fr', 'de', 'it', 'ja', 'ko', 'zh', 'ar', 'hi', 'ru', 'tr'];

class FakeObserver {
  static todas: FakeObserver[] = [];
  observados: Element[] = [];
  desconectado = false;
  constructor(public cb: IntersectionObserverCallback) { FakeObserver.todas.push(this); }
  observe(el: Element) { this.observados.push(el); }
  unobserve(el: Element) { this.observados = this.observados.filter((e) => e !== el); }
  disconnect() { this.desconectado = true; }
  mostrar(el: Element, visible = true) { this.cb([{ target: el, isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
}

function make(o: { lang?: Language; reducir?: boolean; observer?: boolean; plataforma?: string } = {}) {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: !!o.reducir && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }));
  if (o.observer === false) vi.stubGlobal('IntersectionObserver', undefined);
  else vi.stubGlobal('IntersectionObserver', FakeObserver);
  TestBed.configureTestingModule({ providers: o.plataforma ? [{ provide: PLATFORM_ID, useValue: o.plataforma }] : [] });
  TestBed.inject(TranslationService).setLanguage(o.lang ?? 'es');
  const f = TestBed.createComponent(SalgoHoyPortadaComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('SalgoHoyPortadaComponent', () => {
  beforeEach(() => { FakeObserver.todas = []; });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('lema, recorrido de pasos, seguridad y Coach en español', () => {
    const { el } = make();
    expect(el.querySelector('h1')?.textContent).toContain('No deslices. Sal.');
    expect(el.querySelectorAll('.sh__paso').length).toBe(PASOS.length);
    expect(el.querySelectorAll('.sh__garantia').length).toBe(GARANTIAS.length);
    expect(el.textContent).toContain('Cuenta validada');
    expect(el.textContent).toContain('Dices a qué hora llegas');
    expect(el.textContent).toContain('Nunca decimos dónde estás');
    expect(el.textContent).toContain('Lo cuentas tú en el chat, si quieres');
    expect(el.textContent).toContain('El Coach te arma el plan');
  });
  it('nunca promete que el lugar se revela tras el match ni dice cifras, modelos o «imposible»', () => {
    for (const lang of IDIOMAS) {
      for (const [k, row] of Object.entries(SALGO_HOY_TRANSLATIONS)) {
        void k;
        expect(row[lang] ?? '').not.toMatch(/imposible|impossible|GPT|Gemini|Gemma|Qwen|LLM/i);
      }
    }
    const es = Object.values(SALGO_HOY_TRANSLATIONS).map((r) => r.es).join(' ');
    expect(es).not.toMatch(/tras el match|después del match|Madriguera/i);
  });
  it('los 13 idiomas están completos en cada texto', () => {
    for (const [k, row] of Object.entries(SALGO_HOY_TRANSLATIONS)) {
      for (const l of IDIOMAS) expect((row[l] ?? '').trim(), `${k}.${l}`).not.toBe('');
    }
  });
  it('todas las claves que usa la plantilla existen', () => {
    const ts = TestBed.inject(TranslationService);
    const usadas = ['kicker', 'title', 'sub', 'cta', 'cta2', 'demo.alt', 'demo.caption', 'steps.title', 'safe.title', 'coach.title', 'coach.d',
      ...PASOS.flatMap((p) => [`${p}.t`, `${p}.d`]), ...GARANTIAS.flatMap((g) => [`${g}.t`, `${g}.d`])];
    for (const u of usadas) expect(SALGO_HOY_TRANSLATIONS['sh.' + u], u).toBeTruthy();
    expect(ts).toBeTruthy();
  });
  it('Bodoni solo en los alfabetos que cubre; en árabe la letra del sistema y sin errores', () => {
    for (const l of IDIOMAS) {
      TestBed.resetTestingModule();
      const { el } = make({ lang: l });
      expect(el.querySelector('.sh--bodoni') !== null).toBe(IDIOMAS_BODONI.includes(l));
      expect(el.querySelector('h1')?.textContent?.trim()).toBeTruthy();
    }
  });
  it('árabe: el documento queda de derecha a izquierda', () => {
    make({ lang: 'ar' });
    expect(document.documentElement.dir).toBe('rtl');
    TestBed.inject(TranslationService).setLanguage('es');
  });
  it('el anillo y las luces son decorativos o tienen nombre, sin siluetas ni caras', () => {
    const { el } = make();
    expect(el.querySelector('svg')?.getAttribute('role')).toBe('img');
    expect(el.querySelector('svg')?.getAttribute('aria-label')).toContain('anillo dorado');
    expect(el.querySelector('.sh__luces')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelectorAll('.sh__luz').length).toBe(LUCES.length);
    expect(el.querySelector('img')).toBeNull();
  });
  it('con «reducir movimiento» todo se ve de inmediato y no se observa nada', () => {
    const { el } = make({ reducir: true });
    expect(FakeObserver.todas.length).toBe(0);
    expect(el.querySelectorAll('[data-reveal]:not(.in)').length).toBe(0);
  });
  it('sin IntersectionObserver también se muestra todo', () => {
    const { el } = make({ observer: false });
    expect(el.querySelectorAll('[data-reveal]:not(.in)').length).toBe(0);
  });
  it('en el servidor no toca el navegador', () => {
    const { el } = make({ plataforma: 'server' });
    expect(FakeObserver.todas.length).toBe(0);
    expect(el.querySelector('.in')).toBeNull();
  });
  it('al entrar en pantalla revela una sola vez y el anillo se gasta hasta la mitad', () => {
    const { el } = make();
    const obs = FakeObserver.todas[0];
    const dial = el.querySelector('[data-anillo]') as HTMLElement;
    const arco = el.querySelector('[data-arco]') as SVGCircleElement;
    const animar = vi.fn(() => ({ cancel: vi.fn() }) as unknown as Animation);
    (arco as unknown as { animate: unknown }).animate = animar;
    obs.mostrar(dial, false);
    expect(dial.classList.contains('in')).toBe(false);
    obs.mostrar(dial);
    expect(dial.classList.contains('in')).toBe(true);
    expect(obs.observados).not.toContain(dial);
    expect(animar).toHaveBeenCalledTimes(1);
    const [cuadros, opciones] = animar.mock.calls[0] as unknown as [Keyframe[], KeyframeAnimationOptions];
    expect(cuadros[1]['strokeDashoffset']).toBeCloseTo(ANILLO_LARGO * ANILLO_FINAL, 5);
    expect(opciones.iterations).toBeUndefined();
    const paso = el.querySelector('.sh__paso') as HTMLElement;
    obs.mostrar(paso);
    expect(paso.classList.contains('in')).toBe(true);
    expect(animar).toHaveBeenCalledTimes(1);
  });
  it('si el navegador no tiene Web Animations deja el anillo quieto en su valor final', () => {
    const { el } = make();
    const dial = el.querySelector('[data-anillo]') as HTMLElement;
    const arco = el.querySelector('[data-arco]') as SVGCircleElement;
    (arco as unknown as { animate: unknown }).animate = undefined;
    expect(() => FakeObserver.todas[0].mostrar(dial)).not.toThrow();
    expect(arco.style.strokeDashoffset).not.toBe('');
  });
  it('si falta el arco no falla', () => {
    const { el } = make();
    el.querySelector('[data-arco]')?.remove();
    expect(() => FakeObserver.todas[0].mostrar(el.querySelector('[data-anillo]') as HTMLElement)).not.toThrow();
  });
  it('al destruir desconecta el observador y cancela la animación (sin fugas)', () => {
    const { f, el } = make();
    const cancelar = vi.fn();
    (el.querySelector('[data-arco]') as unknown as { animate: unknown }).animate = () => ({ cancel: cancelar });
    FakeObserver.todas[0].mostrar(el.querySelector('[data-anillo]') as HTMLElement);
    f.destroy();
    expect(FakeObserver.todas[0].desconectado).toBe(true);
    expect(cancelar).toHaveBeenCalled();
  });
  it('destruir sin haber animado tampoco falla', () => {
    const { f } = make({ reducir: true });
    expect(() => f.destroy()).not.toThrow();
  });
});
