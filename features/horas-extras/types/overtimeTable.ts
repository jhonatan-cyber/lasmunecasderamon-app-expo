import type { OvertimeRecord } from '@/features/horas-extras/types/overtimeTypes';

export type OvertimeStatusFilter = 'all' | 'por_cobrar' | 'cobrado';
export type OvertimeSortField = 'fecha_crea' | 'fecha_mod' | 'total' | 'hora';
export type OvertimeSortOrder = 'asc' | 'desc';

export interface OvertimeUserRow extends OvertimeRecord {
    registros: number;
}