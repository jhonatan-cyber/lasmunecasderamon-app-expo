import { formatCurrency } from '@/utils/format';

export const formatearMonto = (valor: number | string | null | undefined): string =>
    formatCurrency(valor ?? 0);

export const parseMonto = (montoFormateado: string): number => {
    const limpio = montoFormateado.replace(/\./g, '');
    return limpio === '' ? 0 : Number(limpio);
};

export const formatearInputMonto = (texto: string): string => {
    const limpio = texto.replace(/\D/g, '').slice(0, 12);
    return limpio.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const fechaValida = (valor?: string | null): Date | null => {
    if (!valor) return null;
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? null : fecha;
};

export const formatearHoraApertura = (valor?: string | null): string => {
    const fecha = fechaValida(valor);
    return fecha
        ? fecha.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
        : '—';
};

export const formatearFechaApertura = (valor?: string | null): string => {
    const fecha = fechaValida(valor);
    return fecha
        ? fecha.toLocaleString('es-CL', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '—';
};
