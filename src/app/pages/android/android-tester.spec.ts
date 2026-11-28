import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ANDROID_ENV, ANDROID_STORES } from './android-env';
import { ANDROID_SITE_MODE } from './android-mode';
import { AndroidPageComponent } from './android-page.component';
import { androidTesterLink, betaCards, safeGooglePlay } from '../../ui/lottie/beta-links';

const PLAY = 'https://play.google.com/apps/testing/com.example';
const FAD = 'https://appdistribution.firebase.dev/i/ejemplo';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15';
const PIXEL = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) Chrome/120.0 Mobile Safari/537.36';
const OLD = 'Mozilla/5.0 (Linux; Android 5.0; SM-G900F) Chrome/80.0 Mobile Safari/537.36';
const latest = { versionName: '1.0.0', versionCode: 1, file: 'app.apk', sizeBytes: 1000000, sha256: 'a'.repeat(64), minAndroid: 8 };
const res = (status: number) => ({ ok: status === 200, status, json: () => Promise.resolve(latest) });

let current: string | null = null;
async function make(mode: 'solicitud' | 'descarga', play: string | null, status = 200, ua = MAC) {
  const env = { userAgent: ua, maxTouchPoints: 0, online: () => true, origin: 'https://example.com', fetch: async () => res(status) };
  current = play;
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: ANDROID_STORES, useFactory: () => ({ testflight: null, googlePlay: current }) }, { provide: ANDROID_ENV, useValue: env }, { provide: ANDROID_SITE_MODE, useValue: mode }] });
  const f = TestBed.createComponent(AndroidPageComponent);
  f.detectChanges();
  for (let i = 0; i < 5; i++) { await new Promise((r) => setTimeout(r, 0)); f.detectChanges(); }
  const el = f.nativeElement as HTMLElement;
  return {
    tester: el.querySelector('[data-test=android-tester]') as HTMLAnchorElement | null,
    apk: el.querySelector('a[download]'),
    ask: el.querySelector('a[href^="mailto:"]'),
    retry: el.querySelector('[data-view=unavailable] button, [data-view=offline] button'),
  };
}

describe('/android con enlace de prueba', () => {
  it('solicitud: Google Play (misma pestaña) y «Pide acceso», sin APK', async () => {
    const r = await make('solicitud', PLAY);
    expect(r.tester?.getAttribute('href')).toBe(PLAY);
    expect(r.tester?.getAttribute('target')).toBeNull();
    expect(r.ask).not.toBeNull();
    expect(r.apk).toBeNull();
  });
  it('descarga en Android: una acción principal (el APK), Google Play como enlace discreto y nada que pedir', async () => {
    const r = await make('descarga', PLAY, 200, PIXEL);
    expect(r.apk?.getAttribute('href')).toContain('app.apk');
    expect(r.tester?.classList.contains('and__btn')).toBe(false);
    expect(r.ask).toBeNull();
  });
  it('descarga en computador: sin botón de APK (se abre en el teléfono con el QR)', async () => {
    const r = await make('descarga', PLAY);
    expect(r.apk).toBeNull();
    expect(r.tester).not.toBeNull();
  });
  it('descarga sin APK o con latest.json roto: mensaje con reintento, sin botón roto ni solicitud', async () => {
    for (const status of [404, 500]) {
      const r = await make('descarga', PLAY, status, PIXEL);
      expect(r.retry).not.toBeNull();
      expect(r.ask).toBeNull();
      expect(r.apk).toBeNull();
    }
  });
  it('teléfono demasiado viejo: Google Play, sin descarga', async () => {
    const r = await make('descarga', PLAY, 404, OLD);
    expect(r.tester).not.toBeNull();
    expect(r.apk).toBeNull();
  });
  it('App Distribution como respaldo; enlace ajeno o null: la página queda como antes', async () => {
    expect((await make('solicitud', FAD)).tester?.getAttribute('href')).toBe(FAD);
    for (const link of [null, 'https://evil.example/x']) {
      const r = await make('solicitud', link);
      expect(r.tester).toBeNull();
      expect(r.ask).not.toBeNull();
    }
  });
  it('lista blanca y prioridad; el JSON publicado apunta a la prueba de Google Play', () => {
    expect(safeGooglePlay(PLAY)).toBe(PLAY);
    for (const bad of [null, 'http://play.google.com/x', 'https://evil.example/x', 'https://']) expect(safeGooglePlay(bad)).toBeNull();
    expect(androidTesterLink(betaCards({ googlePlay: PLAY, appDistribution: FAD }))).toBe(PLAY);
    expect(androidTesterLink(betaCards({ appDistribution: FAD }))).toBe(FAD);
    expect(androidTesterLink(betaCards({}))).toBeNull();
    expect(androidTesterLink()).toMatch(/^https:\/\/play\.google\.com\/apps\/testing\/com\./);
  });
});
