import type { MirrorDriver } from './driver';

export interface MirrorMigration {
    version: number;
    name: string;
    statements: string[];
}

export const MIRROR_SCHEMA_VERSION = 3;

export const MIRROR_MIGRATIONS: readonly MirrorMigration[] = [
    {
        version: 1,
        name: 'cache_y_meta',
        statements: [
            `CREATE TABLE IF NOT EXISTS mirror_cache (
                key TEXT PRIMARY KEY NOT NULL,
                payload TEXT NOT NULL,
                synced_at INTEGER NOT NULL,
                source TEXT
            )`,
            `CREATE INDEX IF NOT EXISTS idx_mirror_cache_synced_at ON mirror_cache (synced_at)`,
            `CREATE TABLE IF NOT EXISTS mirror_meta (
                key TEXT PRIMARY KEY NOT NULL,
                value TEXT NOT NULL,
                updated_at INTEGER NOT NULL
            )`,
        ],
    },
    {
        version: 2,
        name: 'outbox_de_intenciones',
        statements: [

`CREATE TABLE IF NOT EXISTS outbox (
                id TEXT PRIMARY KEY NOT NULL,
                type TEXT NOT NULL,
                payload TEXT NOT NULL,
                label TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'pendiente',
                attempts INTEGER NOT NULL DEFAULT 0,
                last_error TEXT,
                applied_at INTEGER,
                response TEXT
            )`,
            `CREATE INDEX IF NOT EXISTS idx_outbox_status ON outbox (status, created_at ASC)`,
        ],
    },
    {
        version: 3,
        name: 'propietario_y_reintentos',
        statements: [
            'ALTER TABLE outbox ADD COLUMN owner_id TEXT',
            'ALTER TABLE outbox ADD COLUMN next_attempt_at INTEGER NOT NULL DEFAULT 0',
            'CREATE INDEX IF NOT EXISTS idx_outbox_owner ON outbox (owner_id, status, next_attempt_at)',
        ],
    },
];

const LEDGER_STATEMENT = `CREATE TABLE IF NOT EXISTS mirror_schema_migrations (
    version INTEGER PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    applied_at INTEGER NOT NULL
)`;

export function planMigrations(
    applied: readonly number[],
    migrations: readonly MirrorMigration[] = MIRROR_MIGRATIONS
): MirrorMigration[] {
    const done = new Set(applied);
    return migrations.filter(migration => !done.has(migration.version)).sort((a, b) => a.version - b.version);
}

export function readAppliedVersions(driver: MirrorDriver): number[] {
    const rows = driver.getAll<{ version: number }>(
        'SELECT version FROM mirror_schema_migrations ORDER BY version ASC'
    );
    return rows.map(row => Number(row.version));
}

export function ensureMirrorSchema(
    driver: MirrorDriver,
    now: () => number = () => Date.now()
): number {
    driver.exec(LEDGER_STATEMENT);

    const applied = readAppliedVersions(driver);
    const pending = planMigrations(applied, MIRROR_MIGRATIONS);

    for (const migration of pending) {
        driver.transaction(() => {
            migration.statements.forEach(statement => driver.exec(statement));
            driver.run(
                'INSERT OR REPLACE INTO mirror_schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
                [migration.version, migration.name, now()]
            );
        });
    }

    if (pending.length > 0) {
        return pending[pending.length - 1].version;
    }
    return applied[applied.length - 1] ?? 0;
}
