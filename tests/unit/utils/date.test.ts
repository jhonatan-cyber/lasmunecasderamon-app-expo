import { describe, expect, it } from 'vitest';

import {
  esFechaISO,
  hoyISO,
  sumarMeses,
  vencimientoCalculado,
} from '@/utils/date';

describe('esFechaISO', () => {
  it('acepta solo el formato AAAA-MM-DD', () => {
    expect(esFechaISO('2026-01-31')).toBe(true);
    expect(esFechaISO('31-01-2026')).toBe(false);
    expect(esFechaISO('')).toBe(false);
    expect(esFechaISO(null)).toBe(false);
  });

  it('rechaza fechas inexistentes y acepta años bisiestos', () => {
    expect(esFechaISO('2026-02-31')).toBe(false);
    expect(esFechaISO('2026-13-01')).toBe(false);
    expect(esFechaISO('2026-04-31')).toBe(false);
    expect(esFechaISO('2024-02-29')).toBe(true);
    expect(esFechaISO('2025-02-29')).toBe(false);
  });
});

describe('hoyISO', () => {
  it('devuelve la fecha local en ISO', () => {
    expect(hoyISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('sumarMeses', () => {
  it('suma meses naturales', () => {
    expect(sumarMeses('2026-01-15', 2)).toBe('2026-03-15');
    expect(sumarMeses('2026-11-10', 3)).toBe('2027-02-10');
  });

  it('recorta el día al fin de mes', () => {
    expect(sumarMeses('2026-01-31', 1)).toBe('2026-02-28');
    expect(sumarMeses('2026-01-31', 2)).toBe('2026-03-31');
  });

  it('conserva los años menores que 0100 al sumar meses', () => {
    expect(sumarMeses('0099-12-15', 1)).toBe('0100-01-15');
  });

  it('devuelve null con datos inválidos', () => {
    expect(sumarMeses('2026/01/01', 1)).toBe(null);
    expect(sumarMeses('2026-02-31', 1)).toBe(null);
    expect(sumarMeses('2026-01-01', 0)).toBe(null);
    expect(sumarMeses('2026-01-01', 1.5)).toBe(null);
  });
});

describe('vencimientoCalculado', () => {
  it('calcula desde la elaboración', () => {
    expect(vencimientoCalculado('2026-01-10', '6')).toBe('2026-07-10');
  });

  it('calcula desde hoy si la elaboración no es válida', () => {
    expect(vencimientoCalculado('', '1')).not.toBe(null);
  });
});
