import BETA from '../beta-links.json';

/**
 * Enlaces de respaldo mientras la app no tenga ficha pública: las URL de App Store (`id6756385489`) y Google Play
 * respondían 404 (verificado el 2026-12-11), así que no se ofrecen. iPhone va a la beta de TestFlight y Android a la
 * página de descarga del propio sitio. Remote Config (`store_url_ios` / `store_url_android`) sigue mandando.
 */
export const STORE_IOS_FALLBACK: string = BETA.testflight;
export const STORE_ANDROID_FALLBACK = 'https://www.blacksugar21.com/android/';
