import { describe, expect, it } from 'vitest';

import { formatCurrency, formatThousands, safeNumber } from '@/utils/format';

describe('formatCurrency', () => {
    it('separa los miles al estilo chileno', () => {
        expect(formatCurrency(1234567)).toBe('$1.234.567');
        expect(formatCurrency(250000)).toBe('$250.000');
    });

    it('acepta montos numéricos como texto', () => {
        expect(formatCurrency('15000')).toBe('$15.000');
    });

    it('muestra 0 cuando no hay monto', () => {
        expect(formatCurrency(null as unknown as number)).toBe('$0');
        expect(formatCurrency(undefined as unknown as number)).toBe('$0');
        expect(formatCurrency('')).toBe('$0');
    });
});

describe('formatThousands', () => {
    it('deja solo dígitos y separa miles', () => {
        expect(formatThousands('1234')).toBe('1.234');
        expect(formatThousands(1234567)).toBe('1.234.567');
    });

    it('devuelve vacío sin dígitos', () => {
        expect(formatThousands('')).toBe('');
        expect(formatThousands('$')).toBe('');
    });
});

describe('safeNumber', () => {
    it('lee un monto escrito con separadores de miles', () => {
        expect(safeNumber('1.234')).toBe(1234);
        expect(safeNumber('')).toBe(0);
        expect(safeNumber(null)).toBe(0);
    });
});
