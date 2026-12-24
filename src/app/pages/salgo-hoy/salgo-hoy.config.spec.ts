import { describe, expect, it } from 'vitest';
import { SALGO_HOY_PORTADA } from '../../salgo-hoy.config';

describe('interruptor de la portada «Salgo hoy»', () => {
  it('viene apagado: la función aún no existe en las apps', () => {
    expect(SALGO_HOY_PORTADA).toBe(false);
  });
});
