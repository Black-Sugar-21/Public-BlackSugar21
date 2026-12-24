import { isPlatformBrowser } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, PLATFORM_ID, computed, inject } from '@angular/core';
import { TranslationService } from '../../translation.service';
import { AvatarLuzComponent } from '../../ui/atoms/avatar-luz.component';

/** Idiomas que Bodoni Moda cubre (latín y latín extendido); en el resto se usa la letra del sistema. */
export const IDIOMAS_BODONI = ['es', 'en', 'pt', 'fr', 'de', 'it', 'tr'];
/** Circunferencia del anillo de la demostración (r = 84). */
export const ANILLO_LARGO = 2 * Math.PI * 84;
/** Fracción del anillo que queda al terminar la animación. */
export const ANILLO_FINAL = 0.5;
/** Orden del recorrido: rato y lugar → hora de llegada → llegas → la sala → mantén presionado → match. */
export const PASOS = ['s1', 's6', 's2', 's3', 's4', 's5'] as const;
export const GARANTIAS = ['safe1', 'safe2', 'safe3', 'safe4'] as const;
/** Luces de ejemplo (inicial y paleta): personas inventadas, sin fotos ni caras. */
export const LUCES = [
  { n: 'M', p: 0 },
  { n: 'V', p: 1 },
  { n: 'L', p: 2 },
  { n: 'T', p: 3 },
  { n: 'A', p: 4 },
] as const;

/**
 * Portada «No deslices. Sal.»: anillo dorado que se gasta, recorrido en pasos, seguridad y Coach.
 * Todo con lo nativo del navegador (SVG, CSS y Web Animations): sin dependencias, animaciones de una sola vez
 * y quietas con «reducir movimiento». Las ilustraciones usan luces con inicial, sin personas reales ni locales reales.
 */
@Component({
  selector: 'app-salgo-hoy-portada',
  imports: [AvatarLuzComponent],
  templateUrl: './salgo-hoy-portada.component.html',
  styleUrl: './salgo-hoy-portada.component.css',
})
export class SalgoHoyPortadaComponent implements AfterViewInit, OnDestroy {
  private readonly tr = inject(TranslationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platform = inject(PLATFORM_ID);
  private observer: IntersectionObserver | null = null;
  private animacion: Animation | null = null;

  protected readonly pasos = PASOS;
  protected readonly garantias = GARANTIAS;
  protected readonly luces = LUCES;
  protected readonly largo = ANILLO_LARGO;
  protected readonly restante = ANILLO_LARGO * (1 - ANILLO_FINAL);
  /** Bodoni solo en títulos y solo donde cubre el alfabeto. */
  protected readonly bodoni = computed(() => IDIOMAS_BODONI.includes(this.tr.currentLanguage()));

  protected t(key: string): string {
    return this.tr.translate(key);
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platform)) return;
    const root = this.host.nativeElement;
    const reducir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const bloques = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (reducir || typeof IntersectionObserver === 'undefined') {
      bloques.forEach((b) => b.classList.add('in'));
      return;
    }
    this.observer = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.classList.add('in');
        this.observer?.unobserve(el);
        if (el.hasAttribute('data-anillo')) this.gastarAnillo();
      }
    }, { threshold: 0.25 });
    bloques.forEach((b) => this.observer?.observe(b));
  }

  /** El anillo parte lleno y se gasta hasta la mitad, una sola vez. */
  private gastarAnillo(): void {
    const arco = this.host.nativeElement.querySelector<SVGCircleElement>('[data-arco]');
    if (!arco || typeof arco.animate !== 'function') return;
    this.animacion = arco.animate(
      [{ strokeDashoffset: 0 }, { strokeDashoffset: this.largo * ANILLO_FINAL }],
      { duration: 2600, delay: 500, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' },
    );
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.animacion?.cancel();
    this.animacion = null;
  }
}
