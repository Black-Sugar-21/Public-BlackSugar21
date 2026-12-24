import { describe, expect, it } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { AvatarLuzComponent } from './avatar-luz.component';
import { COLOR_LETRA, PALETAS_LUZ, contraste, estadoAvatar, fondoDeLetra, huellaLuz, inicialLuz, paletaLuz } from './avatar-luz';

describe('avatar-luz · lógica', () => {
  it('la huella es estable y el color siempre es el mismo para el mismo identificador', () => {
    expect(huellaLuz('abc')).toBe(huellaLuz('abc'));
    expect(paletaLuz('abc')).toBe(paletaLuz('abc'));
    expect(huellaLuz('')).toBe(0x811c9dc5);
  });
  it('reparte los identificadores entre las 12 paletas', () => {
    const usadas = new Set<number>();
    for (let i = 0; i < 400; i++) usadas.add(PALETAS_LUZ.indexOf(paletaLuz('u' + i)));
    expect(usadas.size).toBe(12);
  });
  it('la inicial: primera letra en mayúscula, Bodoni solo en latín', () => {
    expect(inicialLuz('  camila')).toEqual({ letra: 'C', bodoni: true });
    expect(inicialLuz('Ñandú').letra).toBe('Ñ');
    expect(inicialLuz('Ömer').bodoni).toBe(true);
    expect(inicialLuz('Иван')).toEqual({ letra: 'И', bodoni: false });
    expect(inicialLuz('أحمد').bodoni).toBe(false);
    expect(inicialLuz('田中').bodoni).toBe(false);
  });
  it('sin nombre, con emoji o con números: solo la luz', () => {
    for (const n of [null, undefined, '', '   ', '😀', '123', '🙂 Ana'.slice(0, 2)]) expect(inicialLuz(n).letra).toBe('');
    expect(inicialLuz('🙂 Ana').letra).toBe('A');
  });
  it('la letra tiene contraste de al menos 3:1 en las 12 paletas', () => {
    for (const p of PALETAS_LUZ) expect(contraste(COLOR_LETRA, fondoDeLetra(p))).toBeGreaterThanOrEqual(3);
  });
  it('contraste: blanco sobre negro es 21 y es simétrico', () => {
    expect(contraste('#ffffff', '#000000')).toBeCloseTo(21, 0);
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contraste('#777777', '#777777')).toBeCloseTo(1, 5);
  });
  it('estados: oculto manda; sin foto o con error, luz; con foto, cargando y luego foto', () => {
    expect(estadoAvatar({ foto: 'x', fotoFalla: false, fotoLista: true, oculto: true })).toBe('oculto');
    expect(estadoAvatar({ foto: null, fotoFalla: false, fotoLista: false, oculto: false })).toBe('luz');
    expect(estadoAvatar({ foto: 'x', fotoFalla: true, fotoLista: false, oculto: false })).toBe('luz');
    expect(estadoAvatar({ foto: 'x', fotoFalla: false, fotoLista: false, oculto: false })).toBe('cargando');
    expect(estadoAvatar({ foto: 'x', fotoFalla: false, fotoLista: true, oculto: false })).toBe('foto');
  });
});

describe('AvatarLuzComponent', () => {
  function make(inputs: Record<string, unknown>) {
    const f = TestBed.createComponent(AvatarLuzComponent);
    for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
    f.detectChanges();
    return { f, el: f.nativeElement as HTMLElement };
  }
  const av = (el: HTMLElement) => el.querySelector('.av') as HTMLElement;

  it('sin foto: luz con la inicial y el nombre como etiqueta (no «imagen»)', () => {
    const { el } = make({ id: 'u1', nombre: 'camila' });
    expect(av(el).getAttribute('role')).toBe('img');
    expect(av(el).getAttribute('aria-label')).toBe('camila');
    expect(el.querySelector('.av__letra')?.textContent?.trim()).toBe('C');
    expect(el.querySelector('img')).toBeNull();
  });
  it('alfabeto que Bodoni no cubre: letra del sistema', () => {
    const { el } = make({ id: 'u1', nombre: 'Иван' });
    expect(el.querySelector('.av__letra')?.classList.contains('av__letra--sistema')).toBe(true);
  });
  it('sin nombre ni emoji: solo la luz, con etiqueta de respaldo', () => {
    const { el } = make({ id: 'u1', nombre: '😀', etiquetaVacia: 'Sin nombre' });
    expect(el.querySelector('.av__letra')).toBeNull();
    expect(av(el).getAttribute('aria-label')).toBe('Sin nombre');
  });
  it('paleta fijada por índice (también negativo o mayor que 12)', () => {
    const a = make({ id: 'x', nombre: 'A', indicePaleta: 6 });
    expect(av(a.el).style.getPropertyValue('--c1')).toBe(PALETAS_LUZ[6].c1);
    const b = make({ id: 'x', nombre: 'A', indicePaleta: -1 });
    expect(av(b.el).style.getPropertyValue('--c1')).toBe(PALETAS_LUZ[11].c1);
    const c = make({ id: 'x', nombre: 'A', indicePaleta: 13 });
    expect(av(c.el).style.getPropertyValue('--c1')).toBe(PALETAS_LUZ[1].c1);
  });
  it('con foto: cargando, luego visible; si falla, cae a la luz', () => {
    const { f, el } = make({ id: 'u1', nombre: 'Ana', foto: 'https://x/y.jpg' });
    expect(av(el).classList.contains('av--cargando')).toBe(true);
    const img = el.querySelector('img') as HTMLImageElement;
    img.dispatchEvent(new Event('load'));
    f.detectChanges();
    expect(av(el).classList.contains('av--cargando')).toBe(false);
    expect(img.classList.contains('av__foto--lista')).toBe(true);
    img.dispatchEvent(new Event('error'));
    f.detectChanges();
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.av__letra')).toBeTruthy();
  });
  it('oculto: gris con borde punteado y sin foto; propio: aro dorado y «+»', () => {
    const o = make({ id: 'u1', nombre: 'Ana', foto: 'x', oculto: true });
    expect(av(o.el).classList.contains('av--oculto')).toBe(true);
    expect(o.el.querySelector('img')).toBeNull();
    const p = make({ id: 'u1', nombre: 'Ana', propio: true, tamano: 96 });
    expect(av(p.el).classList.contains('av--propio')).toBe(true);
    expect(p.el.querySelector('.av__mas')?.getAttribute('aria-hidden')).toBe('true');
    expect(av(p.el).style.getPropertyValue('--t')).toBe('96px');
  });
});
