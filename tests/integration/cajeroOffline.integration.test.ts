import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { API_URL, apiClientSafe } from '@/api/client';
import { connectivity } from '@/services/connectivity';
import { getMirror, MIRROR_KEYS, MIRROR_MAX_AGE_MS, setMirrorForTests } from '@/services/mirror';
import { createMirrorRepository, type MirrorRepository } from '@/services/mirror/repository';
import { ensureMirrorSchema, MIRROR_SCHEMA_VERSION } from '@/services/mirror/schema';
import { createOutboxRepository, type OutboxRepository } from '@/services/outbox/repository';
import {
    createOutboxService,
    IDEMPOTENCY_HEADER,
    type OutboxService,
} from '@/services/outbox/service';
import type { OutboxIntent } from '@/services/outbox/types';
import { TokenStorage } from '@/utils/tokenStorage';
import { createNodeSqliteMirrorDriver } from '../helpers/nodeSqliteMirrorDriver';

const CAJERO = { email: 'Pepe', password: '10101010' };
const CUENTA_INEXISTENTE = '00000000-0000-0000-0000-000000000000';

const RUN = `probe-integracion-${Date.now()}-`;

const serverUp = await (async () => {
    try {
        await fetch(`${API_URL}/sales?limit=1`, { method: 'GET' });
        return true;
    } catch {
        return false;
    }
})();

if (!serverUp) {
    console.warn(
        `[integración] El dashboard no responde en ${API_URL}. Se saltea la prueba.\n` +
            '             Levantalo con: cd lasmunecasderamon-dashboard && PORT=3000 pnpm dev'
    );
}

const goOffline = () => connectivity.handleNetworkState({ isConnected: false });
const goOnline = () =>
    connectivity.handleNetworkState({ isConnected: true, isInternetReachable: true });

describe.skipIf(!serverUp)('modo offline del cajero · contra el dashboard real', () => {
    let driver: ReturnType<typeof createNodeSqliteMirrorDriver>;
    let mirror: MirrorRepository;
    let repository: OutboxRepository;
    let outbox: OutboxService;
    let token = '';
    let probeCounter = 0;

    beforeAll(async () => {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(CAJERO),
        });

        const body = (await res.json()) as { token?: string; refreshToken?: string };
        token = body.token ?? '';
        expect(token, 'el login del cajero tiene que devolver token').not.toBe('');

        // El token vive en el storage (no hay caché en memoria): hay que guardarlo
        // ahí, como hace la app real al iniciar sesión. Si no, las peticiones
        // salen sin cabecera Authorization y el servidor responde 401.
        await TokenStorage.saveToken(token);
        if (body.refreshToken) await TokenStorage.saveRefreshToken(body.refreshToken);

        driver = createNodeSqliteMirrorDriver();
        ensureMirrorSchema(driver);
        mirror = createMirrorRepository(driver);
        setMirrorForTests(mirror);

        repository = createOutboxRepository(driver, {
            createId: () => `${RUN}${++probeCounter}`,
        });
        outbox = createOutboxService(repository);

        goOnline();
    });

    afterAll(async () => {
        outbox?.clear();
        await TokenStorage.removeTokens().catch(() => undefined);
        setMirrorForTests(null);
        driver?.close();
    });

    it('aplica el esquema del espejo con SQL real', () => {
        const aplicadas = driver.getAll<{ version: number }>(
            'SELECT version FROM mirror_schema_migrations ORDER BY version ASC'
        );

        expect(aplicadas.map(row => Number(row.version))).toEqual([1, 2, 3]);
        expect(MIRROR_SCHEMA_VERSION).toBe(3);
    });

    describe('espejo de lectura (solo lecturas al servidor real)', () => {
        const claves = [
            {
                nombre: 'listado de ventas',
                key: () => `${MIRROR_KEYS.salesList}.caja-integration`,
                endpoint: () => `/sales?limit=50&caja_id=caja-integration&_t=${Date.now()}`,
                maxAgeMs: MIRROR_MAX_AGE_MS.dinero,
            },
            {
                nombre: 'estado de caja',
                key: () => MIRROR_KEYS.cashregisterStatus,
                endpoint: () => `/cashregister/status`,
                maxAgeMs: MIRROR_MAX_AGE_MS.dinero,
            },
        ];

        it.each(claves)(
            'espeja «$nombre» y lo sirve sin red sin tocar el servidor',
            async ({ key, endpoint, maxAgeMs }) => {
                const clave = key();

const online = await mirror.readThroughDetailed<any>(
                    clave,
                    () => apiClientSafe(endpoint()),
                    { maxAgeMs }
                );

                expect(online.fromCache, 'con red no debe venir del espejo').toBe(false);
                expect(online.error).toBeNull();

                const guardado = mirror.get<any>(clave);
                expect(guardado, `«${clave}» tiene que quedar en SQLite`).not.toBeNull();
                expect(guardado!.data).toEqual(online.data);

goOffline();
                try {
                    const offline = await mirror.readThroughDetailed<any>(
                        clave,
                        () => {
                            throw new Error('no debería llamarse al servidor sin red');
                        },
                        { maxAgeMs }
                    );

                    expect(offline.fromCache).toBe(true);
                    expect(offline.syncedAt).toBe(online.syncedAt);
                    expect(offline.data).toEqual(online.data);
                } finally {
                    goOnline();
                }
            }
        );

    });

    describe('cola de intenciones', () => {
        let ventaIntent: OutboxIntent;
        let consumosIntent: OutboxIntent;
        let cobroIntent: OutboxIntent;

        it('sin red no manda nada y deja las intenciones guardadas', async () => {
            goOffline();

            const t0 = Date.now();
            ventaIntent = await outbox.enqueueAndSend({
                type: 'sale.create',
                payload: {
                    detalles: [],
                    metodo_pago: 'efectivo',
                    sub_total: 0,
                    total: 0,
                    propina: 0,
                },
                label: 'Sonda venta',
            });
            consumosIntent = await outbox.enqueueAndSend({
                type: 'account.consumptions',
                payload: {
                    id_cuenta: CUENTA_INEXISTENTE,
                    consumos: { detalles: [{ producto_id: 'p-1', cantidad: 1 }], usuarios: [] },
                },
                label: 'Sonda consumos',
            });

cobroIntent = await outbox.enqueueAndSend({
                type: 'account.checkout',
                payload: {
                    id_cuenta: CUENTA_INEXISTENTE,
                    metodo_pago: 'efectivo',
                    total_cobrado: 1000,
                    propina: 0,
                },
                label: 'Sonda cobro',
            });

            expect(ventaIntent.status).toBe('pendiente');
            expect(consumosIntent.status).toBe('pendiente');
            expect(cobroIntent.status).toBe('pendiente');
            expect(outbox.pendingCount()).toBe(3);

const deviceDate = (ventaIntent.payload as any).device_date;
            expect(typeof deviceDate).toBe('string');
            expect(Math.abs(new Date(deviceDate).getTime() - t0)).toBeLessThan(5_000);

const enSqlite = driver.getAll<{ id: string }>('SELECT id FROM outbox ORDER BY created_at');
            expect(enSqlite.map(row => row.id)).toEqual([
                ventaIntent.id,
                consumosIntent.id,
                cobroIntent.id,
            ]);
        });

        it('al volver la red se drena sola y el servidor contesta de verdad', async () => {
            goOnline();
            const summary = await outbox.flush();

            expect(summary.skipped).toBe(false);

            const venta = repository.get(ventaIntent.id)!;
            const consumos = repository.get(consumosIntent.id)!;
            const cobro = repository.get(cobroIntent.id)!;

expect(venta.status).toBe('fallida');
            expect(venta.lastError).toContain('Al menos un detalle es requerido');

expect(consumos.status).toBe('fallida');
            expect(consumos.lastError).toBeTruthy();

expect(cobro.status).toBe('pendiente');
            expect(cobro.lastError).toBe('Primero sincroniza o revisa los consumos de esta cuenta.');

expect(repository.listFlushable(6)).toHaveLength(1);

expect((repository.get(ventaIntent.id)!.payload as any).device_date).toBe(
                (ventaIntent.payload as any).device_date
            );
        });

        it('la clave que viajó es la que el servidor usa para deduplicar', async () => {

const res = await fetch(`${API_URL}/sales`, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                    authorization: `Bearer ${token}`,
                    [IDEMPOTENCY_HEADER]: ventaIntent.id,
                },
                body: JSON.stringify({
                    detalles: [{ producto_id: 'p-1', cantidad: 1, precio: 1, sub_total: 1 }],
                    metodo_pago: 'metodo-que-no-existe',
                    sub_total: 1,
                    total: 1,
                    propina: 0,
                }),
            });

            expect(res.status).toBe(400);
            expect(res.headers.get('x-idempotent-replay')).toBe('1');

            const body = (await res.json()) as any;

expect(body.error?.code).toBe('VALIDATION_ERROR');
            expect(body.error?.details?.[0]?.path).toEqual(['detalles']);
            expect(body.message).toBe('Error de validación');

expect(repository.get(ventaIntent.id)!.lastError).toBe(body.error.message);
        });

        it('no re-ejecuta una operación que quedó sin resolver', async () => {
            const res = await fetch(`${API_URL}/accounts/${CUENTA_INEXISTENTE}`, {
                method: 'PUT',
                headers: {
                    'content-type': 'application/json',
                    authorization: `Bearer ${token}`,
                    [IDEMPOTENCY_HEADER]: consumosIntent.id,
                },
                body: JSON.stringify({ detalles: [], usuarios: [] }),
            });

expect(res.status).toBe(409);
            const body = (await res.json()) as { code?: string };
            expect(body.code).toBe('IDEMPOTENCY_FALLIDA');
        });

        it('la clave del cobro queda registrada aunque la app lo retenga', async () => {
            const res = await fetch(
                `${API_URL}/accounts/${CUENTA_INEXISTENTE}/charge-with-sale`,
                {
                    method: 'POST',
                    headers: {
                        'content-type': 'application/json',
                        authorization: `Bearer ${token}`,
                        [IDEMPOTENCY_HEADER]: cobroIntent.id,
                    },
                    body: JSON.stringify({ metodo_pago: 'efectivo', total_cobrado: 1000 }),
                }
            );

expect(res.status).toBe(404);
            const body = (await res.json()) as { code?: string; message?: string };
            expect(body.code).toBe('NOT_FOUND');
            expect(body.message).toContain('no encontrado');

const res2 = await fetch(
                `${API_URL}/accounts/${CUENTA_INEXISTENTE}/charge-with-sale`,
                {
                    method: 'POST',
                    headers: {
                        'content-type': 'application/json',
                        authorization: `Bearer ${token}`,
                        [IDEMPOTENCY_HEADER]: cobroIntent.id,
                    },
                    body: JSON.stringify({ metodo_pago: 'efectivo', total_cobrado: 1000 }),
                }
            );
            expect(res2.status).toBe(409);
            const body2 = (await res2.json()) as { code?: string };
            expect(body2.code).toBe('IDEMPOTENCY_FALLIDA');
        });

        it('no vuelve a enviar lo ya resuelto', async () => {
            const antes = repository.list().length;
            await outbox.flush();

            expect(repository.list()).toHaveLength(antes);

expect(repository.listFlushable(6)).toHaveLength(1);
        });
    });

it('identifica las sondas que hay que limpiar en el servidor', () => {
        const ids = repository.list().map(intent => intent.id);

        expect(ids.every(id => id.startsWith(RUN))).toBe(true);
        console.warn(`[integración] Limpiar en el dashboard: ${RUN}*`);
    });
});
