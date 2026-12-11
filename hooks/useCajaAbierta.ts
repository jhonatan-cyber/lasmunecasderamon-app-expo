import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useCajaAbiertaStore } from '@/store/cajaAbiertaStore';
import { eventBus } from '@/utils/eventBus';
import { REALTIME_EVENT_NAMES } from '@/utils/realtime';

export function useCajaAbierta() {
    const cajaAbierta = useCajaAbiertaStore((state) => state.cajaAbierta);
    const cajaInfo = useCajaAbiertaStore((state) => state.cajaInfo);
    const loading = useCajaAbiertaStore((state) => state.loading);
    const refresh = useCajaAbiertaStore((state) => state.refresh);
    const reset = useCajaAbiertaStore((state) => state.reset);
    const userId = useAuthStore((state) => state.user?.id ?? null);
    const usuarioAnterior = useRef<string | number | null>(null);

useEffect(() => {
        if (userId === null || usuarioAnterior.current === userId) return;
        usuarioAnterior.current = userId;
        reset();
        void refresh();
    }, [userId, refresh, reset]);

useEffect(() => {
        const suscripciones = [
            eventBus.addListener(REALTIME_EVENT_NAMES.refreshRequests, () => {
                void refresh();
            }),
            eventBus.addListener(
                REALTIME_EVENT_NAMES.sseEvent,
                (payload: { type?: string } | undefined) => {
                    const tipo = payload?.type;
                    if (tipo === 'cash_register_closed' || tipo === 'cash_register_opened') {
                        void refresh();
                    }
                }
            ),
        ];

        return () => {
            suscripciones.forEach((suscripcion) => suscripcion.remove());
        };
    }, [refresh]);

    return {
        cajaAbierta,
        cajaInfo,
        loading,

        bloqueado: cajaAbierta === false,
        refresh,
    };
}
