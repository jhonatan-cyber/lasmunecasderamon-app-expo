import type { MetodoPago } from './api';

export type PaymentMethod = Exclude<MetodoPago, ''>;
export type MetodoPagoPedido = Extract<
  PaymentMethod,
  'efectivo' | 'tarjeta' | 'transferencia'
>;
export type MetodoPagoEntrada = MetodoPagoPedido;

export type { MetodoPago };
