import { TestBed } from '@angular/core/testing';
import { UI_ICONS, UiIconComponent } from './ui-icon.component';

function render(name: string): HTMLElement {
  const fixture = TestBed.createComponent(UiIconComponent);
  fixture.componentRef.setInput('name', name);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('UiIconComponent', () => {
  it('dibuja cada icono como SVG decorativo con al menos un trazo', () => {
    for (const name of Object.keys(UI_ICONS)) {
      const svg = render(name).querySelector('svg')!;
      expect(svg.getAttribute('aria-hidden'), name).toBe('true');
      expect(svg.getAttribute('stroke')).toBe('currentColor');
      expect(svg.querySelectorAll('path').length, name).toBe(UI_ICONS[name].length);
      expect(UI_ICONS[name].length, name).toBeGreaterThan(0);
    }
  });

  it('un nombre desconocido o vacío no dibuja trazos (sin romper)', () => {
    expect(render('no-existe').querySelectorAll('path').length).toBe(0);
    expect(render('').querySelectorAll('path').length).toBe(0);
  });
});
