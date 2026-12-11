import { Component, ChangeDetectionStrategy, Inject, OnDestroy, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser, Location } from '@angular/common';
import { Router } from '@angular/router';
import { CoachWidgetComponent } from './coach-widget.component';
import { SeoService } from './services/seo.service';

/**
 * Dedicated FULLSCREEN coach view for mobile — the `/coach` route. Reuses the existing coach widget
 * in `embedded` mode (the widget is NOT modified). Being a real page means:
 *   • nothing renders behind it → no page peeking under the keyboard,
 *   • the OS back gesture / button closes it (history.back) and returns to the previous view.
 * The page sizes itself to the EXACT visible viewport (visualViewport) so the embedded widget's
 * composer always sits above the on-screen keyboard.
 */
@Component({
  selector: 'app-coach-page',
  standalone: true,
  imports: [CommonModule, CoachWidgetComponent],
  templateUrl: './coach-page.component.html',
  styleUrls: ['./coach-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoachPageComponent implements OnDestroy {
  readonly isBrowser: boolean;
  /** Visible-viewport rectangle (top = offsetTop, height) — keeps the composer above the keyboard. */
  readonly rect = signal<{ top: number; height: number } | null>(null);
  private vvHandler = () => {
    const vv: any = (window as any).visualViewport;
    if (vv) this.rect.set({ top: Math.round(vv.offsetTop), height: Math.round(vv.height) });
  };
  /** This fullscreen page is MOBILE-ONLY — on desktop the coach is the floating widget card, so send
   *  desktop (or a resize-to-desktop) back to '/' where the widget renders. */
  private guardDesktop = () => { if (this.isBrowser && window.innerWidth > 600) this.router.navigate(['/']); };

  constructor(@Inject(PLATFORM_ID) platformId: object, private location: Location, private router: Router, seo: SeoService) {
    // Sin esto la página prerenderizada heredaba el canonical de la portada.
    seo.update({
      title: 'Coach IA · Black Sugar 21',
      description: 'Habla con tu coach de inteligencia emocional para citas y recibe una idea concreta para tu próxima conversación.',
      url: '/coach',
    });
    this.isBrowser = isPlatformBrowser(platformId);
    if (this.isBrowser) {
      this.guardDesktop();
      window.addEventListener('resize', this.guardDesktop);
      // While on /coach, tint the ROOT to the coach colour (#15151A) so every pixel — including any
      // strip behind the keyboard — exactly matches the coach (no #0A0A0A vs #15151A seam).
      document.documentElement.classList.add('coach-route');
      const vv: any = (window as any).visualViewport;
      if (vv) { vv.addEventListener('resize', this.vvHandler); vv.addEventListener('scroll', this.vvHandler); this.vvHandler(); }
    }
  }

  back() { this.location.back(); }

  ngOnDestroy() {
    const vv: any = this.isBrowser ? (window as any).visualViewport : null;
    if (vv) { vv.removeEventListener('resize', this.vvHandler); vv.removeEventListener('scroll', this.vvHandler); }
    if (this.isBrowser) { window.removeEventListener('resize', this.guardDesktop); document.documentElement.classList.remove('coach-route'); }
  }
}
