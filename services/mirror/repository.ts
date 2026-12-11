import { connectivity } from '@/services/connectivity';
import logger from '@/utils/logger';

import type { MirrorDriver, MirrorParam } from './driver';

export interface MirrorRecord<T> {
    data: T;
    syncedAt: number;
    source: string | null;
}

export interface MirrorWriteOptions {

    source?: string;
    syncedAt?: number;
}

export interface MirrorReadOptions {

maxAgeMs?: number;

isOffline?: () => boolean;

    onFallback?: (error: Error) => void;
}

export interface MirrorReadResult<T> {
    data: T;

    fromCache: boolean;
    syncedAt: number;

    error: Error | null;
}

export type MirrorFallbackDecision =
    | { action: 'fetch' }
    | { action: 'cached' }
    | { action: 'fail' };

export class OfflineCacheMissError extends Error {
    readonly code = 'OFFLINE_CACHE_MISS';
    readonly key: string;

    constructor(key: string) {
        super('Sin conexión y sin datos guardados para esta sección.');
        this.name = 'OfflineCacheMissError';
        this.key = key;
    }
}

export function decideMirrorFallback(input: {
    online: boolean;
    hasCache: boolean;
    cacheAgeMs: number | null;
    maxAgeMs?: number;
}): MirrorFallbackDecision {
    if (input.online) return { action: 'fetch' };

    const freshEnough =
        input.maxAgeMs === undefined ||
        (input.cacheAgeMs !== null && input.cacheAgeMs <= input.maxAgeMs);

    if (input.hasCache && freshEnough) return { action: 'cached' };
    return { action: 'fail' };
}

export interface MirrorRepository {
    put<T>(key: string, data: T, options?: MirrorWriteOptions): void;
    get<T>(key: string): MirrorRecord<T> | null;
    remove(key: string): void;
    clear(): void;
    keys(): string[];
    getMeta(key: string): string | null;
    setMeta(key: string, value: string): void;
    readThrough<T>(key: string, fetcher: () => Promise<T>, options?: MirrorReadOptions): Promise<T>;
    readThroughDetailed<T>(
        key: string,
        fetcher: () => Promise<T>,
        options?: MirrorReadOptions
    ): Promise<MirrorReadResult<T>>;
}

interface CacheRow {
    payload: string;
    synced_at: number;
    source: string | null;
}

interface MetaRow {
    value: string;
}

export function createMirrorRepository(
    driver: MirrorDriver,
    options: { isOffline?: () => boolean; now?: () => number; ownerId?: () => string | null } = {}
): MirrorRepository {
    const isOffline = options.isOffline ?? (() => connectivity.isOffline());
    const now = options.now ?? (() => Date.now());
    const owner = () => options.ownerId?.() ?? null;
    const cacheKey = (key: string) => options.ownerId ? `user:${owner() ?? 'sin-sesion'}:${key}` : key;

    const remove = (key: string) => {
        try {
            driver.run('DELETE FROM mirror_cache WHERE key = ?', [cacheKey(key)]);
        } catch (error) {
            logger.captureException(error, { context: 'mirror:remove', key });
        }
    };

const readFirst = <T>(source: string, params: MirrorParam[] = []): T | null => {
        try {
            return driver.getFirst<T>(source, params);
        } catch (error) {
            logger.warn('Espejo local: no se pudo leer; se ignora el dato guardado', { error });
            return null;
        }
    };

    const get = <T>(key: string): MirrorRecord<T> | null => {
        if (options.ownerId && !owner()) return null;
        const row = readFirst<CacheRow>(
            'SELECT payload, synced_at, source FROM mirror_cache WHERE key = ?',
            [cacheKey(key)]
        );
        if (!row) return null;

        try {
            return {
                data: JSON.parse(row.payload) as T,
                syncedAt: Number(row.synced_at),
                source: row.source ?? null,
            };
        } catch (error) {

            logger.warn('Espejo local: payload ilegible, se descarta', { key, error });
            remove(key);
            return null;
        }
    };

    const put = <T>(key: string, data: T, write: MirrorWriteOptions = {}) => {
        if (options.ownerId && !owner()) return;
        try {
            driver.run(
                'INSERT OR REPLACE INTO mirror_cache (key, payload, synced_at, source) VALUES (?, ?, ?, ?)',
                [cacheKey(key), JSON.stringify(data), write.syncedAt ?? now(), write.source ?? null]
            );
        } catch (error) {
            logger.captureException(error, { context: 'mirror:put', key });
        }
    };

    const readThroughDetailed = async <T>(
        key: string,
        fetcher: () => Promise<T>,
        read: MirrorReadOptions = {}
    ): Promise<MirrorReadResult<T>> => {

const offline = (read.isOffline ?? isOffline)();
        const originalOwner = owner();
        const cached = get<T>(key);
        const cacheAgeMs = cached ? now() - cached.syncedAt : null;

        const decision = decideMirrorFallback({
            online: !offline,
            hasCache: Boolean(cached),
            cacheAgeMs,
            maxAgeMs: read.maxAgeMs,
        });

        if (decision.action === 'cached' && cached) {
            return { data: cached.data, fromCache: true, syncedAt: cached.syncedAt, error: null };
        }

        if (decision.action === 'fail') {
            throw new OfflineCacheMissError(key);
        }

        try {
            const data = await fetcher();
            if (options.ownerId && originalOwner !== owner()) throw new Error('La sesión cambió durante la consulta.');

const syncedAt = now();
            put(key, data, { syncedAt });
            return { data, fromCache: false, syncedAt, error: null };
        } catch (error) {
            const failure = error instanceof Error ? error : new Error(String(error));
            if (cached && (!options.ownerId || originalOwner === owner())) {

read.onFallback?.(failure);
                logger.warn('Espejo local: servidor inaccesible, se usa el dato guardado', {
                    key,
                    error: failure,
                });
                return {
                    data: cached.data,
                    fromCache: true,
                    syncedAt: cached.syncedAt,
                    error: failure,
                };
            }
            throw failure;
        }
    };

    return {
        put,
        get,
        remove,
        clear: () => {
            try {
                driver.run('DELETE FROM mirror_cache');
            } catch (error) {
                logger.captureException(error, { context: 'mirror:clear' });
            }
        },
        keys: () => {
            try {
                return driver
                    .getAll<{ key: string }>('SELECT key FROM mirror_cache ORDER BY key ASC')
                    .map(row => row.key);
            } catch (error) {
                logger.captureException(error, { context: 'mirror:keys' });
                return [];
            }
        },
        getMeta: (key: string) => {
            const row = readFirst<MetaRow>('SELECT value FROM mirror_meta WHERE key = ?', [key]);
            return row?.value ?? null;
        },
        setMeta: (key: string, value: string) => {
            try {
                driver.run(
                    'INSERT OR REPLACE INTO mirror_meta (key, value, updated_at) VALUES (?, ?, ?)',
                    [key, value, now()]
                );
            } catch (error) {
                logger.captureException(error, { context: 'mirror:setMeta', key });
            }
        },
        readThrough: async <T>(
            key: string,
            fetcher: () => Promise<T>,
            read: MirrorReadOptions = {}
        ): Promise<T> => {
            const result = await readThroughDetailed<T>(key, fetcher, read);
            return result.data;
        },
        readThroughDetailed,
    };
}
