import * as SQLite from 'expo-sqlite';

import { MIRROR_DATABASE_NAME, type MirrorDriver, type MirrorParam } from './driver.types';

export { MIRROR_DATABASE_NAME };
export type { MirrorDriver, MirrorParam };

export async function prepareMirrorStorage(): Promise<void> {}

export function createExpoMirrorDriver(databaseName: string = MIRROR_DATABASE_NAME): MirrorDriver {
    const db = SQLite.openDatabaseSync(databaseName);

    return {
        exec: source => db.execSync(source),
        run: (source, params = []) => {
            db.runSync(source, params);
        },
        getFirst: <T>(source: string, params: MirrorParam[] = []) =>
            db.getFirstSync<T>(source, params),
        getAll: <T>(source: string, params: MirrorParam[] = []) => db.getAllSync<T>(source, params),
        transaction: task => db.withTransactionSync(task),
    };
}
