

export const MIRROR_DATABASE_NAME = 'lasmunecas-offline-mirror.db';

export type MirrorParam = string | number | null | boolean | Uint8Array | ArrayBuffer;

export interface MirrorDriver {
    exec(source: string): void;
    run(source: string, params?: MirrorParam[]): void;
    getFirst<T>(source: string, params?: MirrorParam[]): T | null;
    getAll<T>(source: string, params?: MirrorParam[]): T[];
    transaction(task: () => void): void;
}

