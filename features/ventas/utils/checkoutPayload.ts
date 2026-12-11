

export interface CheckoutPayloadInput {
    cuentaId: string | number;
    metodoPago: string;

    subtotal: number;
    propina: number;
    habitacionId?: string | number | null;
}

export interface AccountCheckoutPayload {
    id_cuenta: string;
    metodo_pago: string;
    total_cobrado: number;
    propina: number;
    habitacion_id: string | null;
}

export function buildCheckoutPayload(input: CheckoutPayloadInput): AccountCheckoutPayload {
    return {
        id_cuenta: String(input.cuentaId),
        metodo_pago: input.metodoPago,
        total_cobrado: Number(input.subtotal || 0),
        propina: Number(input.propina || 0),
        habitacion_id: input.habitacionId != null ? String(input.habitacionId) : null,
    };
}

export function describeCheckout(label: {
    codigo?: string | null;

    total?: number;
}): string {
    const partes = [`Cobro $${Number(label.total ?? 0).toLocaleString('es-CL')}`];
    if (label.codigo) partes.push(String(label.codigo));
    return partes.join(' · ');
}
