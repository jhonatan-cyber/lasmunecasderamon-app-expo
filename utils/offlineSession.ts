

export const OFFLINE_SESSION_GRACE_MS = 12 * 60 * 60 * 1000;

export const CLOCK_ROLLBACK_TOLERANCE_MS = 5 * 60 * 1000;

export const OFFLINE_SESSION_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export const OFFLINE_SESSION_STORAGE_KEY = 'offline_session_v1';

export interface OfflineSession {
    userId: string;

    savedAt: number;
}

export function createOfflineSession(
    userId: string | null | undefined,
    now: number = Date.now()
): OfflineSession | null {
    if (!userId) return null;
    return { userId, savedAt: now };
}

export function offlineSessionAgeMs(session: OfflineSession, now: number = Date.now()): number {
    return now - session.savedAt;
}

export function isOfflineSessionValid(
    session: OfflineSession | null | undefined,
    now: number = Date.now(),
    graceMs: number = OFFLINE_SESSION_GRACE_MS
): boolean {
    if (!session || !session.userId) return false;
    if (!Number.isFinite(session.savedAt)) return false;
    if (session.savedAt > now + CLOCK_ROLLBACK_TOLERANCE_MS) return false;

    return offlineSessionAgeMs(session, now) <= graceMs;
}

export function offlineSessionRemainingMs(
    session: OfflineSession | null | undefined,
    now: number = Date.now(),
    graceMs: number = OFFLINE_SESSION_GRACE_MS
): number {
    if (!session || !isOfflineSessionValid(session, now, graceMs)) return 0;
    return Math.max(0, graceMs - offlineSessionAgeMs(session, now));
}

export function parseOfflineSession(raw: string | null | undefined): OfflineSession | null {
    if (!raw) return null;

    try {
        const parsed = JSON.parse(raw) as Partial<OfflineSession> | null;
        if (!parsed || typeof parsed !== 'object') return null;
        if (typeof parsed.userId !== 'string' || !parsed.userId) return null;
        if (typeof parsed.savedAt !== 'number' || !Number.isFinite(parsed.savedAt)) return null;
        return { userId: parsed.userId, savedAt: parsed.savedAt };
    } catch {
        return null;
    }
}

export function serializeOfflineSession(session: OfflineSession): string {
    return JSON.stringify(session);
}

export function shouldRefreshOfflineSession(
    session: OfflineSession | null | undefined,
    userId: string | null | undefined,
    now: number = Date.now(),
    intervalMs: number = OFFLINE_SESSION_REFRESH_INTERVAL_MS
): boolean {
    if (!userId) return false;
    if (!session || session.userId !== userId) return true;
    if (!isOfflineSessionValid(session, now)) return true;

    return offlineSessionAgeMs(session, now) >= intervalMs;
}
