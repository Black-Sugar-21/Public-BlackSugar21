import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { estadoAvatar, inicialLuz, paletaLuz, PALETAS_LUZ } from './avatar-luz';

/**
 * Avatar sin foto: luz de tres colores (estable por identificador) con la inicial en Bodoni Moda cursiva.
 * Estados: cargando (un brillo), sin foto, error de carga (cae a la luz), oculto (gris y borde punteado), propio (aro dorado y «+»).
 * Para el lector de pantalla anuncia el nombre, no «imagen».
 */
@Component({
  selector: 'app-avatar-luz',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="av" role="img" [attr.aria-label]="etiqueta()" [class.av--oculto]="estado() === 'oculto'"
          [class.av--cargando]="estado() === 'cargando'" [class.av--propio]="propio()"
          [style.--t.px]="tamano()" [style.--c1]="paleta().c1" [style.--c2]="paleta().c2" [style.--c3]="paleta().c3">
      <span class="av__luz" aria-hidden="true">
        @if (inicial().letra) {
          <span class="av__letra" [class.av__letra--sistema]="!inicial().bodoni">{{ inicial().letra }}</span>
        }
      </span>
      @if (foto() && estado() !== 'luz' && estado() !== 'oculto') {
        <img class="av__foto" [class.av__foto--lista]="estado() === 'foto'" [src]="foto()" alt="" loading="lazy"
             (load)="lista.set(true)" (error)="falla.set(true)" />
      }
      @if (propio()) { <span class="av__mas" aria-hidden="true">+</span> }
    </span>
  `,
  styles: [`
    @font-face { font-family: 'Bodoni Moda'; src: url('/fonts/bodoni-moda-italic.ttf') format('truetype'); font-weight: 400 900; font-style: italic; font-display: swap; }
    :host { display: inline-block; line-height: 0; }
    .av { --t: 48px; position: relative; display: inline-block; width: var(--t); height: var(--t); border-radius: 50%; }
    .av__luz, .av__foto { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; }
    .av__luz {
      display: grid; place-items: center;
      background:
        radial-gradient(60% 45% at 72% 24%, color-mix(in srgb, var(--c3) 95%, transparent), transparent 70%),
        radial-gradient(55% 40% at 26% 76%, color-mix(in srgb, var(--c3) 70%, transparent), transparent 70%),
        radial-gradient(38% 52% at 76% 42%, color-mix(in srgb, var(--c2) 95%, transparent), transparent 70%),
        radial-gradient(34% 30% at 22% 22%, var(--c1), transparent 70%),
        linear-gradient(160deg, var(--c1), #150a22);
      box-shadow: inset 0 0 calc(var(--t) * 0.3) #0c051499;
    }
    .av__letra { font-family: 'Bodoni Moda', 'Playfair Display', Georgia, serif; font-style: italic; font-weight: 500; font-size: calc(var(--t) * 0.56); line-height: 1; color: #fffaf0; transform: translateY(-4%); user-select: none; }
    .av__letra--sistema { font-family: system-ui, sans-serif; font-style: normal; font-weight: 600; }
    .av__foto { width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 0.3s cubic-bezier(0.23, 1, 0.32, 1); }
    .av__foto--lista { opacity: 1; }
    .av--cargando .av__luz::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 30%, #ffffff40 50%, transparent 70%); transform: translateX(-100%); animation: av-brillo 1.2s cubic-bezier(0.23, 1, 0.32, 1) 1 forwards; }
    @keyframes av-brillo { to { transform: translateX(100%); } }
    .av--oculto .av__luz { filter: grayscale(1) brightness(0.5); }
    .av--oculto::after { content: ''; position: absolute; inset: -3px; border-radius: 50%; border: 2px dashed #8b7a9e; }
    .av--propio::before { content: ''; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid #d4af37; }
    .av__mas { position: absolute; right: -2px; bottom: -2px; width: 34%; height: 34%; min-width: 14px; min-height: 14px; border-radius: 50%; background: #d4af37; color: #1a1206; display: grid; place-items: center; font: 700 calc(var(--t) * 0.24) / 1 system-ui, sans-serif; }
    @media (prefers-reduced-motion: reduce) { .av--cargando .av__luz::after { animation: none; display: none; } .av__foto { transition: none; } }
  `],
})
export class AvatarLuzComponent {
  /** Identificador estable (el color sale de aquí). */
  readonly id = input.required<string>();
  readonly nombre = input<string | null>(null);
  readonly foto = input<string | null>(null);
  readonly tamano = input(48);
  readonly oculto = input(false);
  readonly propio = input(false);
  /** Fija una de las 12 paletas (ilustraciones); sin esto se elige por el identificador. */
  readonly indicePaleta = input<number | null>(null);
  /** Nombre que lee el lector de pantalla cuando no hay nombre. */
  readonly etiquetaVacia = input('');

  protected readonly falla = signal(false);
  protected readonly lista = signal(false);

  protected readonly paleta = computed(() => {
    const i = this.indicePaleta();
    const n = PALETAS_LUZ.length;
    return i === null ? paletaLuz(this.id()) : PALETAS_LUZ[((i % n) + n) % n];
  });
  protected readonly inicial = computed(() => inicialLuz(this.nombre()));
  protected readonly etiqueta = computed(() => (this.nombre() ?? '').trim() || this.etiquetaVacia());
  protected readonly estado = computed(() => estadoAvatar({ foto: this.foto(), fotoFalla: this.falla(), fotoLista: this.lista(), oculto: this.oculto() }));
}
