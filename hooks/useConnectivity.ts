import { useEffect, useSyncExternalStore } from 'react';

import { connectivity, type ConnectivityState } from '@/services/connectivity';

export interface UseConnectivityReturn {
    state: ConnectivityState;

    isOnline: boolean;

    isOffline: boolean;

    isUnknown: boolean;
}

const subscribeToConnectivity = (onChange: () => void) => connectivity.subscribe(onChange);
const getConnectivitySnapshot = () => connectivity.getState();

export const useConnectivity = (): UseConnectivityReturn => {
    const state = useSyncExternalStore(
        subscribeToConnectivity,
        getConnectivitySnapshot,
        getConnectivitySnapshot
    );

    useEffect(() => {
        void connectivity.start();
    }, []);

    return {
        state,
        isOnline: state === 'online',
        isOffline: state === 'offline',
        isUnknown: state === 'unknown',
    };
};
