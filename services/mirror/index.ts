import logger from '@/utils/logger';
import { useAuthStore } from '@/store/authStore';

import { createExpoMirrorDriver, MIRROR_DATABASE_NAME, type MirrorDriver } from './driver';
import { createMirrorRepository, type MirrorRepository } from './repository';
import { ensureMirrorSchema, MIRROR_SCHEMA_VERSION } from './schema';

export { OfflineCacheMissError, decideMirrorFallback } from './repository';
export type {
    MirrorReadOptions,
    MirrorReadResult,
    MirrorRecord,
    MirrorRepository,
    MirrorWriteOptions,
} from './repository';
export type { MirrorDriver, MirrorParam } from './driver';
export { MIRROR_DATABASE_NAME, MIRROR_SCHEMA_VERSION };

export const MIRROR_KEYS = {
    categories: 'catalog.categories',
    saleCategories: 'catalog.sale-categories',
    productsByCategory: (categoryId: string) => `catalog.products.${categoryId}`,
    anfitrionas: 'catalog.anfitrionas',
    rooms: 'catalog.rooms',
    roomsAvailable: 'catalog.rooms.disponibles',
    clients: 'catalog.clients',
    config: (group: string, key: string) => `config.${group}.${key}`,
    cashregisterStatus: 'caja.estado',
    cashregisterSummary: 'caja.resumen',
    salesList: 'ventas.listado',
    salesSummary: 'ventas.resumen',

    saleDetail: (id: string | number) => `ventas.detalle.${id}`,

    ordersList: 'pedidos.listado',
    orderDetail: (id: string | number) => `pedidos.detalle.${id}`,
    salesReport: 'ventas.reporte',
    barStock: 'bar.stock',
    barMovements: 'bar.movimientos',

    barTransfers: 'bar.transferencias',

    barContainers: 'bar.envases',
    serviceRequests: 'solicitudes.listado',
    adminDashboard: 'admin.dashboard',
    adminFinancialEvents: 'admin.eventos-financieros',
} as const;

export const MIRROR_META_SCHEMA_VERSION = 'schema_version';

export const MIRROR_MAX_AGE_MS = {

    catalogo: 12 * 60 * 60 * 1000,

    operativo: 6 * 60 * 60 * 1000,

dinero: 2 * 60 * 60 * 1000,
} as const;

let driver: MirrorDriver | null = null;
let repository: MirrorRepository | null = null;
let schemaVersion: number | null = null;

export function getMirrorDriver(): MirrorDriver {
    if (!driver) driver = createExpoMirrorDriver();
    return driver;
}

export function getMirror(): MirrorRepository {
    if (!repository) repository = createMirrorRepository(getMirrorDriver(), {
        ownerId: () => {
            const auth = useAuthStore.getState();
            return auth.user?.id && !auth.sessionExpired ? String(auth.user.id) : null;
        },
    });
    return repository;
}

export function initMirror(): number | null {
    if (schemaVersion !== null) return schemaVersion;

    try {
        const mirror = getMirror();
        schemaVersion = ensureMirrorSchema(getMirrorDriver());
        mirror.setMeta(MIRROR_META_SCHEMA_VERSION, String(schemaVersion));
        return schemaVersion;
    } catch (error) {
        logger.captureException(error, { context: 'mirror:init' });
        return null;
    }
}

export function isMirrorReady(): boolean {
    return schemaVersion !== null;
}

export function setMirrorForTests(injected: MirrorRepository | null): void {
    repository = injected;
    schemaVersion = injected ? (schemaVersion ?? MIRROR_SCHEMA_VERSION) : null;
}
