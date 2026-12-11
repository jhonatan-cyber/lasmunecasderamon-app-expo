import * as Network from 'expo-network';

import logger from '@/utils/logger';

export type ConnectivityState = 'unknown' | 'online' | 'offline';

export interface NetworkSnapshot {
    isConnected?: boolean | null;
    isInternetReachable?: boolean | null;
}

export function classifyNetworkState(
    snapshot: NetworkSnapshot | null | undefined
): ConnectivityState {
    if (!snapshot) return 'unknown';
    if (snapshot.isConnected === false) return 'offline';
    if (snapshot.isInternetReachable === false) return 'offline';
    if (snapshot.isConnected === true || snapshot.isInternetReachable === true) return 'online';
    return 'unknown';
}

export type ConnectivityListener = (state: ConnectivityState) => void;

export class ConnectivityMonitor {
    private state: ConnectivityState = 'unknown';
    private readonly listeners = new Set<ConnectivityListener>();
    private startPromise: Promise<ConnectivityState> | null = null;
    private networkSubscription: { remove?: () => void } | null = null;

    getState(): ConnectivityState {
        return this.state;
    }

isOnline(): boolean {
        return this.state === 'online';
    }

isOffline(): boolean {
        return this.state === 'offline';
    }

handleNetworkState(snapshot: NetworkSnapshot | null | undefined): ConnectivityState {
        const next = classifyNetworkState(snapshot);
        if (next !== this.state) {
            this.state = next;
            this.notify(next);
        }
        return next;
    }

subscribe(listener: ConnectivityListener): () => void {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    }

start(): Promise<ConnectivityState> {
        if (!this.startPromise) {
            this.startPromise = this.bootstrap();
        }
        return this.startPromise;
    }

    private async bootstrap(): Promise<ConnectivityState> {
        try {
            this.handleNetworkState(await Network.getNetworkStateAsync());
            this.networkSubscription = Network.addNetworkStateListener(state => {
                this.handleNetworkState(state);
            });
        } catch (error) {
            logger.captureException(error, { context: 'connectivity:start' });
        }
        return this.state;
    }

    private notify(state: ConnectivityState) {
        this.listeners.forEach(listener => {
            try {
                listener(state);
            } catch (error) {
                logger.captureException(error, { context: 'connectivity:listener' });
            }
        });
    }
}

export const connectivity = new ConnectivityMonitor();
