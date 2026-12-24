# Changelog

## 2026-12-11: direcciones con barra final y sin enlaces de tienda rotos

- Sitemap, canonical, `og:url`, JSON-LD y `llms.txt` usan la barra final (sin ella Hosting respondía 301). `/coach` tiene su propio canonical.
- Las URL de App Store y Google Play (404) dejan de ofrecerse: de respaldo quedan TestFlight y `/android`.

## 2026-11-26: Android pasa a «Pide acceso»

- `blacksugar21.com`: el botón Android dice «Pide acceso» y abre un correo de solicitud; `/android` ya no ofrece descarga ni lee `latest.json` (13 idiomas). Motivo: los APK de descarga directa publicados no abrían (traían la protección automática de Google Play). Interruptor único `ANDROID_MODE` en `src/app/pages/android/android-mode.ts`: para reactivar la descarga, cambiarlo a `'descarga'`, solo con un APK que abra.

## Sin publicar: portada «No deslices. Sal.» (Salgo hoy)

- Portada nueva (`src/app/pages/salgo-hoy/`): lema, anillo dorado que se gasta (SVG y Web Animations, una sola vez, quieto con «reducir movimiento»), recorrido en seis pasos (incluye «Dices a qué hora llegas; si no llegas, nadie te vio»), seguridad y Coach. 13 idiomas (`salgo-hoy.i18n.ts`, revisados por la prueba de paridad), árabe de derecha a izquierda, sin `window` sin guardia.
- Detrás de `SALGO_HOY_PORTADA` (`src/app/salgo-hoy.config.ts`), APAGADO: la portada actual sigue intacta hasta que la función exista en las apps.
- Avatar sin foto «luz + inicial» (`src/app/ui/atoms/avatar-luz*.ts`): sin siluetas; Bodoni Moda (OFL, `public/fonts/`) solo en títulos e iniciales latinas.
- Seguridad (texto): nunca decimos dónde estás ni mostramos distancia; el lugar solo lo cuenta la persona en el chat.

## Sin publicar

- **Web `blacksugar21.com`: «Android (beta)» junto a TestFlight y página `/android`** (13 idiomas, árabe RTL): descarga directa del APK de prueba leyendo `/descargas/android/latest.json` del mismo sitio (8 vistas: cargando, neutral, Google Play gana, otra app → abrir en Chrome, Android viejo, sin conexión, no disponible, lista; iPhone/Mac → TestFlight; computador → QR). Sin APK publicado dice «aún no está lista», nunca un botón roto. Los botones «Android: pide acceso» pasan a «Android (beta)». `latest.json` sin caché y tipo MIME del APK en `firebase.json`.
