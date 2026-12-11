

export type OutboxIntentType =
    | 'order.create'
    | 'sale.create'
    | 'account.consumptions'

    | 'account.checkout';

export type OutboxIntentStatus =

    | 'pendiente'

    | 'enviando'

    | 'aplicada'

    | 'fallida';

export interface OutboxIntent<TPayload = unknown> {

    id: string;
    type: OutboxIntentType;
    payload: TPayload;

    label: string;
    createdAt: number;
    updatedAt: number;
    status: OutboxIntentStatus;
    attempts: number;
    lastError: string | null;
    appliedAt: number | null;

    response: unknown | null;

    ownerId?: string | null;
    nextAttemptAt?: number;
}

export interface OutboxEnqueueInput<TPayload = unknown> {
    type: OutboxIntentType;
    payload: TPayload;
    label?: string;
}
