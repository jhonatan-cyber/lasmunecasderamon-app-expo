import type { CajaInfo, CajaStats } from '@/types/caja';

export type CajaAction =
    | { type: 'SET_LOADING'; payload: boolean }
    | { type: 'SET_REFRESHING'; payload: boolean }
    | { type: 'SET_FROM_CACHE'; payload: boolean }
    | { type: 'SET_CAJA_STATUS'; payload: { abierta: boolean; info: CajaInfo | null } }
    | { type: 'SET_STATS'; payload: CajaStats | null }
    | { type: 'SET_ENTRADAS'; payload: { total: number; cantidad: number } }
    | { type: 'OPEN_MODAL'; payload: 'abrir' | 'cerrar' | 'retiro' }
    | { type: 'CLOSE_MODAL' }
    | { type: 'SET_MONTO'; payload: string }
    | { type: 'SET_MOTIVO'; payload: string }
    | { type: 'SET_SUBMITTING'; payload: boolean };