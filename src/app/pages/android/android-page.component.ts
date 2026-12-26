import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, computed, effect, inject, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslationService } from '../../translation.service';
import { SeoService } from '../../services/seo.service';
import { ANDROID_ENV, ANDROID_STORES } from './android-env';
import { ANDROID_REQUEST_EMAIL, ANDROID_REQUEST_URL, ANDROID_SITE_MODE } from './android-mode';
import {
  AndroidRelease, DEFAULT_DOWNLOADS_PATH, DEFAULT_MIN_ANDROID, androidApkUrl, androidLatestUrl, formatApkSize, formatPublished, parseAndroidRelease,
} from './android-release.util';
import { androidTooOld, chromeIntentUrl, isComputer, readVisitor } from './android-visitor.util';
import { safeAppDistribution, safeGooglePlay } from '../../ui/lottie/beta-links';

type ReleaseState =
  | { readonly status: 'idle' | 'loading' | 'missing' | 'error' | 'offline' }
  | { readonly status: 'ready'; readonly release: AndroidRelease };

/**
 * Lo que muestra la página:
 * - `request`: modo «solicitud» (ver `android-mode.ts`): solo «Pide acceso», sin descarga ni lectura de `latest.json`;
 * - `neutral`: robots, TV, KaiOS… solo texto y enlaces, nunca un botón de descarga;
 * - con enlace de prueba: su botón va arriba en «solicitud»; en «descarga» es un enlace discreto bajo la descarga directa;
 * - `inApp`: Android dentro de otra app (las descargas suelen fallar) → abrir en Chrome;
 * - `tooOld`: Android menor al mínimo de la app;
 * - `offline` / `unavailable`: sin conexión, o `latest.json`/el APK faltan o no se leen;
 * - `ready`: hay versión publicada y su APK existe.
 */
export type AndroidPageView = 'request' | 'loading' | 'neutral' | 'inApp' | 'tooOld' | 'offline' | 'unavailable' | 'ready';

const COPIED_MS = 2200;
/** FSI/PDI: aísla cada dato (versión, tamaño, fecha) para que en árabe no se mezcle con el orden de la frase. */
const isolate = (v: string | number): string => (v === '' ? '' : `\u2068${v}\u2069`);

/** `/android` — descarga directa del APK de prueba que sirve este mismo sitio desde `/descargas/android/`. */
@Component({
  selector: 'app-android-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './android-page.component.html',
  styleUrl: './android-page.component.css',
})
export class AndroidPageComponent {
  private readonly env = inject(ANDROID_ENV);
  private readonly translate = inject(TranslationService);
  private readonly seo = inject(SeoService);

  /** Modo «solicitud»: el interruptor del sitio apaga la descarga directa. */
  readonly asking = inject(ANDROID_SITE_MODE) === 'solicitud';
  readonly requestUrl = ANDROID_REQUEST_URL;
  /** En dos partes: con letra grande el correo se corta después de la «@», nunca en medio del dominio. */
  readonly emailParts = ANDROID_REQUEST_EMAIL.split('@');
  readonly downloadsPath = DEFAULT_DOWNLOADS_PATH;
  readonly pagePath = '/android';
  /** Enlaces públicos de las tiendas, solo si existen de verdad (`src/beta-links.json`). */
  private readonly stores = inject(ANDROID_STORES);
  readonly testflightUrl = this.stores.testflight;
  /** Enlace de prueba (Google Play, o App Distribution): solo https en esos hosts; cualquier otro se ignora. */
  readonly testerUrl = safeGooglePlay(this.stores.googlePlay) ?? safeAppDistribution(this.stores.googlePlay);
  readonly testerIsPlay = !!safeGooglePlay(this.testerUrl);

  readonly visitor = readVisitor(this.env);
  readonly platform = this.visitor.platform;
  readonly onAndroid = this.platform === 'android';
  readonly onComputer = isComputer(this.platform);

  readonly releaseState = signal<ReleaseState>({ status: 'idle' });
  readonly copied = signal(false);
  readonly qrSrc = signal<string | null>(null);
  readonly steps = ['download', 'allow', 'install'] as const;

  private readonly neutral = this.platform === 'bot' || this.platform === 'other';

  readonly view = computed<AndroidPageView>(() => {
    if (this.asking) return 'request';
    if (this.neutral) return 'neutral';
    if (this.onAndroid && this.visitor.inAppBrowser) return 'inApp';
    const state = this.releaseState();
    const tooOld = (min: number | null) => this.onAndroid && androidTooOld(this.visitor.androidVersion, min ?? DEFAULT_MIN_ANDROID);
    if (state.status === 'ready') return tooOld(state.release.minAndroid) ? 'tooOld' : 'ready';
    if (state.status === 'idle' || state.status === 'loading') return 'loading';
    // Sin manifiesto, un teléfono viejo igual oye por qué no puede instalar.
    if (tooOld(null)) return 'tooOld';
    return state.status === 'offline' ? 'offline' : 'unavailable';
  });

  readonly release = computed(() => {
    const s = this.releaseState();
    return s.status === 'ready' ? s.release : null;
  });
  readonly apkHref = computed(() => {
    const r = this.release();
    return r ? androidApkUrl(r, this.downloadsPath) : null;
  });
  readonly dateText = computed(() => formatPublished(this.release()?.publishedAt ?? null, this.translate.currentLanguage()));
  readonly pageUrl = `${this.env.origin}${this.pagePath}`;
  readonly pageUrlText = this.pageUrl.replace(/^https?:\/\//i, '');
  readonly chromeIntent = chromeIntentUrl(this.pageUrl);
  /** En computador: QR para seguir en el teléfono. */
  readonly showShare: boolean;
  /** iPhone, iPad y computadores: el enlace de TestFlight, si existe. */
  readonly showTestflight: boolean;

  private copiedTimer: ReturnType<typeof setTimeout> | undefined;
  private loadId = 0;

  /** Modo «solicitud» sin enlace de prueba: la página queda solo con «Pide acceso». */
  get onlyAsk(): boolean {
    return this.asking && !this.testerUrl;
  }

  constructor() {
    this.showShare = !this.asking && (this.onComputer || this.platform === 'ios') && !this.neutral;
    this.showTestflight = !this.asking && !!this.testflightUrl && !this.onAndroid && !this.neutral;
    effect(() => {
      this.translate.currentLanguage();
      this.seo.update({ title: this.t(this.onlyAsk ? 'android.ask.seoT' : 'android.seoT'), description: this.t(this.onlyAsk ? 'android.ask.b' : 'android.seoD'), url: this.pagePath });
    });
    effect(() => {
      const wants = !this.asking && !this.neutral && !(this.onAndroid && this.visitor.inAppBrowser);
      if (wants && untracked(this.releaseState).status === 'idle') void this.loadRelease();
    });
    if (this.showShare) {
      let stale = false;
      void import('./android-qr.util').then((m) => {
        if (!stale) this.qrSrc.set(m.qrDataUrl(this.pageUrl));
      });
      inject(DestroyRef).onDestroy(() => (stale = true));
    }
    // Vuelve la red: reintenta solo. Solo en el navegador: al prerenderizar no existe `window`.
    const onOnline = () => {
      if (this.releaseState().status === 'offline') void this.loadRelease();
    };
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    if (browser) window.addEventListener('online', onOnline);
    inject(DestroyRef).onDestroy(() => {
      if (browser) window.removeEventListener('online', onOnline);
      clearTimeout(this.copiedTimer);
      this.loadId++;
    });
  }

  t(key: string, params?: Record<string, string | number>): string {
    return this.translate.translate(key, params);
  }

  versionText(): string {
    const r = this.release();
    return r ? this.t('android.version', { version: isolate(r.versionName), size: isolate(formatApkSize(r.sizeBytes, this.translate.currentLanguage())) }) : '';
  }

  minText(): string {
    return this.t('android.old.b', { min: isolate(this.release()?.minAndroid ?? DEFAULT_MIN_ANDROID) });
  }

  /** Lee `latest.json` y comprueba (HEAD) que su APK exista: un manifiesto viejo nunca se vuelve un botón roto. Nunca lanza. */
  async loadRelease(): Promise<void> {
    const id = ++this.loadId;
    this.releaseState.set({ status: 'loading' });
    const next = await this.fetchRelease();
    if (id === this.loadId) this.releaseState.set(next);
  }

  private async fetchRelease(): Promise<ReleaseState> {
    if (!this.env.online()) return { status: 'offline' };
    try {
      const res = await this.env.fetch(androidLatestUrl(this.downloadsPath), { cache: 'no-store' });
      if (res.status === 404) return { status: 'missing' };
      if (!res.ok) return { status: 'error' };
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        return { status: 'missing' }; // el sitio devolvió su página de inicio: no hay latest.json
      }
      const release = parseAndroidRelease(body);
      if (!release) return { status: 'error' };
      const head = await this.env.fetch(androidApkUrl(release, this.downloadsPath), { method: 'HEAD', cache: 'no-store' });
      if (head.status === 404 || head.status === 410) return { status: 'missing' };
      return head.ok ? { status: 'ready', release } : { status: 'error' };
    } catch {
      return { status: this.env.online() ? 'error' : 'offline' };
    }
  }

  retry(): void {
    void this.loadRelease();
  }

  /** Copia el enlace de la página; sin permiso, deja el campo seleccionado para copiar a mano. */
  async copyLink(field: HTMLInputElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.pageUrl);
      this.copied.set(true);
      clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => this.copied.set(false), COPIED_MS);
    } catch {
      field.focus();
      field.select();
    }
  }
}
