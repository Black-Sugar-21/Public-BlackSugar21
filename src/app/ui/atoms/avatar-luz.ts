/**
 * Lógica pura del avatar sin foto «luz + inicial»: nunca siluetas ni íconos de persona.
 * Mismo archivo en el sitio y en el panel (mantener idénticos). Sin dependencias.
 */
export interface PaletaLuz { c1: string; c2: string; c3: string; }

/** 12 paletas de tres colores; c1 oscuro (base), c2 destello, c3 brillo. */
export const PALETAS_LUZ: readonly PaletaLuz[] = [
  { c1: '#1c3f9c', c2: '#ff9d6b', c3: '#d14c8a' },
  { c1: '#7a1f5b', c2: '#ffc55c', c3: '#e0633a' },
  { c1: '#24449e', c2: '#7fe3ff', c3: '#6b4be0' },
  { c1: '#8a2a1c', c2: '#ffd35c', c3: '#e2502f' },
  { c1: '#155a5c', c2: '#ffe08a', c3: '#2fae8c' },
  { c1: '#3a1f86', c2: '#ff8fc4', c3: '#8a3fe0' },
  { c1: '#4a1690', c2: '#ffb067', c3: '#c23a94' },
  { c1: '#0f4c75', c2: '#9be7c4', c3: '#3282b8' },
  { c1: '#6b1d3a', c2: '#ffb199', c3: '#c2456b' },
  { c1: '#2b3a8c', c2: '#c3a6ff', c3: '#7a5af0' },
  { c1: '#7a3a0f', c2: '#ffd08a', c3: '#d9742b' },
  { c1: '#1f5a3a', c2: '#e8f08a', c3: '#3aa874' },
];
export const COLOR_LETRA = '#fffaf0';

/** Huella estable (FNV-1a de 32 bits): el mismo identificador da siempre el mismo número. */
export function huellaLuz(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function paletaLuz(id: string): PaletaLuz {
  return PALETAS_LUZ[huellaLuz(id) % PALETAS_LUZ.length];
}

export interface InicialLuz {
  /** Letra en mayúscula, o '' si no hay (vacío, emoji, números): entonces solo se muestra la luz. */
  letra: string;
  /** true si Bodoni Moda cubre el alfabeto (latín); si no, letra del sistema. */
  bodoni: boolean;
}

export function inicialLuz(nombre: string | null | undefined): InicialLuz {
  const m = /\p{L}/u.exec((nombre ?? '').trim());
  if (!m) return { letra: '', bodoni: false };
  return { letra: m[0].toLocaleUpperCase(), bodoni: /\p{Script=Latin}/u.test(m[0]) };
}

function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

/** Razón de contraste WCAG entre dos colores #rrggbb. */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Color medio donde cae la letra (mezcla ponderada de la paleta). */
export function fondoDeLetra(p: PaletaLuz): string {
  const parte = (i: number) => Math.round(
    0.5 * parseInt(p.c1.slice(i, i + 2), 16) + 0.2 * parseInt(p.c2.slice(i, i + 2), 16) + 0.3 * parseInt(p.c3.slice(i, i + 2), 16));
  const h = (v: number) => v.toString(16).padStart(2, '0');
  return `#${h(parte(1))}${h(parte(3))}${h(parte(5))}`;
}

export type EstadoAvatar = 'luz' | 'cargando' | 'foto' | 'oculto';

/** Estado visible: oculto manda; con foto que aún carga, «cargando»; con error de carga o sin foto, la luz. */
export function estadoAvatar(o: { foto?: string | null; fotoFalla: boolean; fotoLista: boolean; oculto: boolean }): EstadoAvatar {
  if (o.oculto) return 'oculto';
  if (!o.foto || o.fotoFalla) return 'luz';
  return o.fotoLista ? 'foto' : 'cargando';
}
