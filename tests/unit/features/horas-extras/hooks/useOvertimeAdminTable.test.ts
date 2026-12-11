import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useOvertimeAdminTable } from '@/features/horas-extras/hooks/useOvertimeAdminTable';
import type { OvertimeRecord } from '@/features/horas-extras/types/overtimeTypes';

function makeRecord(
    usuario_id: string,
    usuario: string,
    overrides: Partial<OvertimeRecord> = {},
): OvertimeRecord {
    return {
        id_hora_extra: 1,
        usuario_id,
        usuario,
        fecha_crea: '2026-01-01T10:00:00.000Z',
        fecha_mod: null,
        hora: 1,
        monto: 10_000,
        total: 10_000,
        estado: 1,
        ...overrides,
    };
}

describe('useOvertimeAdminTable', () => {
    it('agrupa por empleado y suma horas y montos pendientes', () => {
        const overtime = [
            makeRecord('1', 'Ana', {
                id_hora_extra: 1,
                fecha_crea: '2026-01-01T10:00:00.000Z',
                hora: 2,
                total: 20_000,
            }),
            makeRecord('1', 'Ana', {
                id_hora_extra: 2,
                fecha_crea: '2026-01-03T10:00:00.000Z',
                hora: 3,
                total: 30_000,
                estado: 0,
            }),
            makeRecord('2', 'Bea', {
                id_hora_extra: 3,
                fecha_crea: '2026-01-02T10:00:00.000Z',
                estado: 0,
            }),
        ];
        const { result } = renderHook(() => useOvertimeAdminTable({ overtime }));

        expect(result.current.processedData).toHaveLength(2);
        expect(result.current.processedData[0]).toMatchObject({
            usuario_id: '1',
            hora: 5,
            total: 20_000,
            registros: 2,
            fecha_crea: '2026-01-03T10:00:00.000Z',
        });
        expect(result.current.processedData[1]).toMatchObject({
            usuario_id: '2',
            hora: 1,
            total: 0,
            registros: 1,
        });
    });

    it('aplica los filtros de texto y estado antes de agrupar', () => {
        const overtime = [
            makeRecord('1', 'Ana', { id_hora_extra: 1 }),
            makeRecord('1', 'Ana', { id_hora_extra: 2, estado: 0 }),
            makeRecord('2', 'Beto', { id_hora_extra: 3 }),
        ];
        const { result } = renderHook(() => useOvertimeAdminTable({ overtime }));

        act(() => {
            result.current.setSearchTerm(' ANA ');
            result.current.setStatusFilter('por_cobrar');
        });

        expect(result.current.processedData).toHaveLength(1);
        expect(result.current.processedData[0]).toMatchObject({
            usuario_id: '1',
            registros: 1,
            total: 10_000,
        });

        act(() => result.current.setStatusFilter('cobrado'));

        expect(result.current.processedData).toHaveLength(1);
        expect(result.current.processedData[0]).toMatchObject({
            usuario_id: '1',
            registros: 1,
            total: 0,
        });
    });

    it('ordena por valores numéricos en ambas direcciones', () => {
        const overtime = [
            makeRecord('1', 'Ana', { total: 10_000 }),
            makeRecord('2', 'Beto', { total: 30_000 }),
            makeRecord('3', 'Cami', { total: 20_000 }),
        ];
        const { result } = renderHook(() => useOvertimeAdminTable({ overtime }));

        act(() => {
            result.current.setSortBy('total');
            result.current.setSortOrder('asc');
        });

        expect(result.current.processedData.map((row) => row.usuario_id)).toEqual([
            '1',
            '3',
            '2',
        ]);

        act(() => result.current.setSortOrder('desc'));

        expect(result.current.processedData.map((row) => row.usuario_id)).toEqual([
            '2',
            '3',
            '1',
        ]);
    });

    it('limita los resultados por página y ajusta la página tras filtrar', async () => {
        const overtime = Array.from({ length: 5 }, (_, index) =>
            makeRecord(String(index + 1), `Empleado ${index + 1}`, {
                fecha_crea: `2026-01-0${index + 1}T10:00:00.000Z`,
            }),
        );
        const { result } = renderHook(() => useOvertimeAdminTable({ overtime }));

        act(() => result.current.setPageSize(2));
        await waitFor(() => expect(result.current.pageSize).toBe(2));
        expect(result.current.totalPages).toBe(3);

        act(() => result.current.setPage(3));

        expect(result.current.page).toBe(3);
        expect(result.current.paginatedData).toHaveLength(1);

        act(() => result.current.setSearchTerm('Empleado 1'));
        await waitFor(() => expect(result.current.page).toBe(1));

        expect(result.current.totalPages).toBe(1);
        expect(result.current.paginatedData.map((row) => row.usuario_id)).toEqual(['1']);
    });
});