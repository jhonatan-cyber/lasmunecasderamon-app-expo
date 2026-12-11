import {
    MIRROR_DATABASE_NAME,
    MIRROR_META_SCHEMA_VERSION,
    MIRROR_SCHEMA_VERSION,
    getMirror,
    getMirrorDriver,
    type MirrorDriver,
    type MirrorRepository,
} from '@/services/mirror';
import { getOutbox, getOutboxRepository, type OutboxRepository } from '@/services/outbox';

export const PREVIEW_MAX_CHARS = 400;

export interface DiagnosticsMirrorRow {
    key: string;

    syncedAt: number;

    ageMs: number;
    source: string | null;

    bytes: number;
    preview: string;
}

export interface DiagnosticsOutboxRow {
    id: string;
    type: string;
    label: string;
    status: string;
    attempts: number;
    createdAt: number;
    updatedAt: number;
    lastError: string | null;

    deviceDate: string | null;
    payloadPreview: string;
}

export interface OfflineDiagnostics {
    collectedAt: number;
    db: {
        name: string;
        available: boolean;

        error: string | null;

        appliedSchemaVersion: number | null;

        expectedSchemaVersion: number;
        tables: string[];
    };
    mirror: {
        count: number;
        rows: DiagnosticsMirrorRow[];
    };
    outbox: {

        total: number;

        unresolved: number;
        rows: DiagnosticsOutboxRow[];
    };
}

export interface DiagnosticsDependencies {
    driver?: MirrorDriver;
    mirror?: MirrorRepository;
    outboxRepository?: OutboxRepository | null;
    now?: number;
}

export function previewOf(value: unknown, maxChars = PREVIEW_MAX_CHARS): string {
    let text: string;

    try {
        text = typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
    } catch {
        return '[payload ilegible]';
    }

    return text.length > maxChars ? `${text.slice(0, maxChars)}…` : text;
}

export function collectOfflineDiagnostics(
    deps: DiagnosticsDependencies = {}
): OfflineDiagnostics {
    const now = deps.now ?? Date.now();

    const report: OfflineDiagnostics = {
        collectedAt: now,
        db: {
            name: MIRROR_DATABASE_NAME,
            available: false,
            error: null,
            appliedSchemaVersion: null,
            expectedSchemaVersion: MIRROR_SCHEMA_VERSION,
            tables: [],
        },
        mirror: { count: 0, rows: [] },
        outbox: { total: 0, unresolved: 0, rows: [] },
    };

    let driver: MirrorDriver;
    try {
        driver = deps.driver ?? getMirrorDriver();
    } catch (error) {
        report.db.error = error instanceof Error ? error.message : String(error);
        return report;
    }

try {
        const tablas = driver.getAll<{ name: string }>(
            "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name ASC"
        );
        report.db.tables = tablas.map(fila => String(fila.name));
        report.db.available = report.db.tables.includes('mirror_cache');
    } catch (error) {
        report.db.error = error instanceof Error ? error.message : String(error);
        return report;
    }

    try {
        const mirror = deps.mirror ?? getMirror();
        const aplicada = mirror.getMeta(MIRROR_META_SCHEMA_VERSION);
        report.db.appliedSchemaVersion = aplicada === null ? null : Number(aplicada);

        report.mirror.rows = mirror.keys().flatMap(key => {
            const registro = mirror.get(key);
            if (!registro) return [];

            return [
                {
                    key,
                    syncedAt: registro.syncedAt,
                    ageMs: now - registro.syncedAt,
                    source: registro.source,
                    bytes: JSON.stringify(registro.data)?.length ?? 0,
                    preview: previewOf(registro.data),
                },
            ];
        });
        report.mirror.count = report.mirror.rows.length;
    } catch (error) {
        report.db.error ??= error instanceof Error ? error.message : String(error);
    }

    try {

let outbox = deps.outboxRepository ?? null;
        if (!outbox) {
            getOutbox();
            outbox = getOutboxRepository();
        }

        if (outbox) {
            const filas = outbox.list();
            report.outbox.total = filas.length;
            report.outbox.unresolved = outbox.countUnresolved();
            report.outbox.rows = filas.map(fila => ({
                id: String(fila.id),
                type: String(fila.type),
                label: String(fila.label ?? ''),
                status: String(fila.status),
                attempts: Number(fila.attempts ?? 0),
                createdAt: Number(fila.createdAt ?? 0),
                updatedAt: Number(fila.updatedAt ?? 0),
                lastError: fila.lastError ?? null,
                deviceDate: deviceDateOf(fila.payload),
                payloadPreview: previewOf(fila.payload),
            }));
        }
    } catch (error) {
        report.db.error ??= error instanceof Error ? error.message : String(error);
    }

    return report;
}

function deviceDateOf(payload: unknown): string | null {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;

    const value = (payload as { device_date?: unknown }).device_date;
    return typeof value === 'string' ? value : null;
}
