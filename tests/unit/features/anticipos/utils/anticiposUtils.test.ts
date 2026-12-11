import { describe, expect, it } from 'vitest';

import {
    calcularTotales,
    filtrarAnticipos,
} from '@/features/anticipos/utils/anticiposUtils';
import type { Anticipo } from '@/features/anticipos/types/anticipo';
import { normalizeEstado } from '@/features/anticipos/utils/anticipos';

const anticipo = (
    id: number,
    monto: number,
    estado: number | string,
): Anticipo =>
    ({
        id_solicitud: id,
        usuario_id: 1,
        fecha_crea: '2026-10-01T10:00:00Z',
        fecha_mod: null,
        monto,
        estado,
        estado_texto: '',
    });

describe('normalizeEstado', () => {
    it('reconoce los estados pendientes', () => {
        expect(normalizeEstado(2)).toBe('pendiente');
        expect(normalizeEstado('2')).toBe('pendiente');
        expect(normalizeEstado('pendiente')).toBe('pendiente');
    });

    it('reconoce los estados confirmados o aprobados', () => {
        expect(normalizeEstado(1)).toBe('confirmada');
        expect(normalizeEstado('1')).toBe('confirmada');
        expect(normalizeEstado('confirmada')).toBe('confirmada');
        expect(normalizeEstado('aprobado')).toBe('confirmada');
        expect(normalizeEstado('aprobada')).toBe('confirmada');
    });

    it('reconoce los estados pagados o entregados', () => {
        expect(normalizeEstado(0)).toBe('pagada');
        expect(normalizeEstado('0')).toBe('pagada');
        expect(normalizeEstado('pagada')).toBe('pagada');
        expect(normalizeEstado('pagado')).toBe('pagada');
        expect(normalizeEstado('entregada')).toBe('pagada');
        expect(normalizeEstado('entregado')).toBe('pagada');
    });

    it('reconoce los estados rechazados', () => {
        expect(normalizeEstado(3)).toBe('rechazada');
        expect(normalizeEstado('3')).toBe('rechazada');
        expect(normalizeEstado('rechazada')).toBe('rechazada');
        expect(normalizeEstado('rechazado')).toBe('rechazada');
    });

    it('reconoce los anticipos liquidados en nómina', () => {
        expect(normalizeEstado(4)).toBe('liquidada');
        expect(normalizeEstado('4')).toBe('liquidada');
        expect(normalizeEstado('liquidada')).toBe('liquidada');
        expect(normalizeEstado('liquidado')).toBe('liquidada');
    });

    it('deja pasar un estado desconocido como texto', () => {
        expect(normalizeEstado(9)).toBe('9');
        expect(normalizeEstado('en_revision')).toBe('en_revision');

        expect(normalizeEstado(null)).toBe('');
        expect(normalizeEstado(undefined)).toBe('');
    });
});

describe('filtrarAnticipos', () => {

const solicitudes = [
        anticipo(1, 1000, 2),
        anticipo(2, 2000, 1),
        anticipo(3, 3000, 3),
        anticipo(4, 4000, 'pendiente'),
    ];
    const pagos = [
        anticipo(5, 500, 0),
        anticipo(6, 600, 'pagado'),
        anticipo(7, 700, 4),
    ];

    it('sin filtro muestra todas las entradas unificadas', () => {
        const result = filtrarAnticipos({ filter: 'all', solicitudes, pagos });

        expect(result.map((a) => a.id_solicitud)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });

    it('filtra solo pendientes (solicitados)', () => {
        const result = filtrarAnticipos({ filter: 'pendiente', solicitudes, pagos });
        expect(result.map((a) => a.id_solicitud)).toEqual([1, 4]);
    });

    it('filtra solo aprobados', () => {
        const result = filtrarAnticipos({ filter: 'aprobado', solicitudes, pagos });
        expect(result.map((a) => a.id_solicitud)).toEqual([2]);
    });

    it('filtra solo rechazados', () => {
        const result = filtrarAnticipos({ filter: 'rechazado', solicitudes, pagos });
        expect(result.map((a) => a.id_solicitud)).toEqual([3]);
    });

    it('filtra solo recibidos (pagados/entregados/liquidados)', () => {
        const result = filtrarAnticipos({ filter: 'recibido', solicitudes, pagos });
        expect(result.map((a) => a.id_solicitud)).toEqual([5, 6, 7]);
    });

    it('evita duplicados cuando un pago ya aparece en solicitudes', () => {

        const pagosDuplicados = [
            ...pagos,
            anticipo(1, 1000, 0),
        ];
        const result = filtrarAnticipos({ filter: 'all', solicitudes, pagos: pagosDuplicados });
        const ids = result.map((a) => a.id_solicitud);

        expect(ids.filter((id) => id === 1)).toHaveLength(1);
        expect(ids).toHaveLength(7);
    });

    it('reconoce el ID propio del pago al eliminar duplicados', () => {
        const pagoDuplicado: Anticipo = {
            id_anticipo: 1,
            usuario_id: 1,
            fecha_crea: '2026-10-01T10:00:00Z',
            fecha_mod: null,
            monto: 1000,
            estado: 0,
            estado_texto: '',
        };
        const result = filtrarAnticipos({
            filter: 'all',
            solicitudes: [anticipo(1, 1000, 2)],
            pagos: [pagoDuplicado],
        });

        expect(result).toHaveLength(1);
    });

    it('el parámetro viewMode es ignorado (compatibilidad hacia atrás)', () => {

        const result = filtrarAnticipos({
            viewMode: 'anticipos',
            filter: 'all',
            solicitudes,
            pagos,
        });
        expect(result).toHaveLength(7);
    });
});

describe('calcularTotales', () => {
    it('suma pendientes, confirmados y pagados por separado', () => {
        const solicitudes = [
            anticipo(1, 1000, 2),
            anticipo(2, 2500, 'pendiente'),
            anticipo(3, 4000, 1),
            anticipo(4, 999, 3),
        ];
        const pagos = [
            anticipo(5, 500, 0),
            anticipo(6, 700, 'pagado'),
            anticipo(7, 800, 'pendiente'),
        ];

        expect(calcularTotales(solicitudes, pagos)).toEqual({
            totalPendiente: 3500,
            totalEnCaja: 4000,
            totalPagado: 1200,
        });
    });

    it('sin datos todos los totales son 0', () => {
        expect(calcularTotales([], [])).toEqual({
            totalPendiente: 0,
            totalEnCaja: 0,
            totalPagado: 0,
        });
    });
});
