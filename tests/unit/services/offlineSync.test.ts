import { beforeEach, describe, expect, it, vi } from 'vitest';

import { connectivity } from '@/services/connectivity';
import { createQueueId, offlineSync } from '@/services/offlineSync';

// La cola envía por `@/api/client-safe` (no por el barril `@/api/client`), así
// que se mockea ese módulo: sin esto el test hace fetch real.
vi.mock('@/api/client-safe', () => ({
    apiClientSafe: vi.fn(() => Promise.resolve({ success: true, data: [] })),
}));

describe('createQueueId', () => {
    it('debe generar ids únicos aunque se pida en ráfaga', () => {
        const ids = new Set(Array.from({ length: 200 }, () => createQueueId()));

        expect(ids.size).toBe(200);
    });

    it('debe componer tiempo y azar separados por guion', () => {
        const parts = createQueueId(() => 0.5).split('-');

        expect(parts).toHaveLength(2);
        expect(parts.every(part => part.length > 0)).toBe(true);
    });

    it('debe ser determinista con la fuente de azar inyectada', () => {
        vi.useFakeTimers();
        vi.setSystemTime(1_800_000_000_000);

        expect(createQueueId(() => 0.5)).toBe(createQueueId(() => 0.5));

        vi.useRealTimers();
    });
});

describe('offlineSync y la conectividad unificada', () => {
    beforeEach(async () => {
        // Deja que el bootstrap del monitor consuma el mock de expo-network para
        // que cada caso controle el estado de forma explícita.
        await connectivity.start();
        await offlineSync.clearQueue();
    });

    it('no debe asumir conexión mientras el estado es unknown', () => {
        connectivity.handleNetworkState({});

        expect(offlineSync.isConnected()).toBe(false);
    });

    it('debe seguir al monitor de conectividad', () => {
        connectivity.handleNetworkState({ isConnected: true });
        expect(offlineSync.isConnected()).toBe(true);

        connectivity.handleNetworkState({ isConnected: false });
        expect(offlineSync.isConnected()).toBe(false);
    });

    it('debe encolar sin red y no intentar enviar', async () => {
        const { apiClientSafe } = await import('@/api/client-safe');
        connectivity.handleNetworkState({ isConnected: false });
        vi.mocked(apiClientSafe).mockClear();

        await offlineSync.queueRequest('/orders', 'POST', { codigo: 'ABC12345' });

        expect(await offlineSync.getPendingCount()).toBe(1);
        expect(vi.mocked(apiClientSafe)).not.toHaveBeenCalled();
    });

    it('debe drenar la cola al volver la red', async () => {
        const { apiClientSafe } = await import('@/api/client-safe');
        connectivity.handleNetworkState({ isConnected: false });
        await offlineSync.queueRequest('/orders', 'POST', { codigo: 'ABC12345' });
        expect(await offlineSync.getPendingCount()).toBe(1);

        vi.mocked(apiClientSafe).mockClear();
        connectivity.handleNetworkState({ isConnected: true });

        await vi.waitFor(async () => {
            expect(await offlineSync.getPendingCount()).toBe(0);
        });
        expect(vi.mocked(apiClientSafe)).toHaveBeenCalledWith(
            '/orders',
            expect.objectContaining({ method: 'POST' })
        );
    });

    it('mantiene la clave de idempotencia guardada entre reintentos', async () => {
        const { apiClientSafe } = await import('@/api/client-safe');
        connectivity.handleNetworkState({ isConnected: false });
        await offlineSync.queueRequest('/orders', 'POST', { codigo: 'ABC12345' });
        const queuedRequest = (await offlineSync.getQueue())[0];

        vi.mocked(apiClientSafe)
            .mockClear()
            .mockRejectedValueOnce(new Error('respuesta perdida'))
            .mockResolvedValue({ success: true, data: [] });
        connectivity.handleNetworkState({ isConnected: true });

        await vi.waitFor(async () => {
            expect((await offlineSync.getQueue())[0]?.retries).toBe(1);
        });
        await new Promise(resolve => setTimeout(resolve, 0));
        await offlineSync.triggerSync();

        expect(await offlineSync.getPendingCount()).toBe(0);
        const idempotencyKeys = vi.mocked(apiClientSafe).mock.calls.map(([, options]) =>
            new Headers(options?.headers).get('x-idempotency-key')
        );
        expect(idempotencyKeys).toEqual([queuedRequest.id, queuedRequest.id]);
    });

    it('conserva los agotados en fallidos en vez de descartarlos en silencio', async () => {
        const { apiClientSafe } = await import('@/api/client-safe');
        connectivity.handleNetworkState({ isConnected: false });
        await offlineSync.clearQueue();
        await offlineSync.clearFailed();
        await offlineSync.queueRequest('/orders', 'POST', { codigo: 'AGOTADO' });

        connectivity.handleNetworkState({ isConnected: true });
        vi.mocked(apiClientSafe).mockClear();
        vi.mocked(apiClientSafe).mockRejectedValue(new Error('servidor caído'));

        // Cada flush consume un reintento: tras agotar el tope pasa a fallidos.
        // Se cede el turno entre pasadas porque el propio cambio de red dispara
        // un sync de fondo que puede solaparse (syncInProgress lo serializa).
        for (let i = 0; i < 10 && (await offlineSync.getFailed()).length === 0; i++) {
            await offlineSync.triggerSync();
            await new Promise(resolve => setTimeout(resolve, 0));
        }

        expect(await offlineSync.getPendingCount()).toBe(0);
        const failed = await offlineSync.getFailed();
        expect(failed).toHaveLength(1);
        expect(failed[0].endpoint).toBe('/orders');
    });
});
