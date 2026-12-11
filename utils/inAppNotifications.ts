export type AppNotificationType = 'success' | 'error' | 'info' | 'warning' | 'order';

const TYPE_PRIORITY: Record<AppNotificationType, number> = {
  error: 4,
  order: 3,
  warning: 2,
  success: 1,
  info: 0,
};

const INTERRUPTIVE_TYPES: ReadonlySet<AppNotificationType> = new Set(['error', 'order']);

export interface ShowToastParams {
  type?: AppNotificationType;
  text1?: string;
  text2?: string;
  visibilityTime?: number;
}

export interface AppNotification {
  id: number;
  type: AppNotificationType;
  text1?: string;
  text2?: string;
  visibilityTime: number;
}

type Listener = (notification: AppNotification | null) => void;

const DEFAULT_VISIBILITY_MS = 4000;

const listeners = new Set<Listener>();
const queue: AppNotification[] = [];
let current: AppNotification | null = null;
let nextId = 1;

function emit() {
  for (const listener of listeners) listener(current);
}

export function showToast(params: ShowToastParams) {
  const notification: AppNotification = {
    id: nextId++,
    type: params.type ?? 'info',
    text1: params.text1,
    text2: params.text2,
    visibilityTime: params.visibilityTime ?? DEFAULT_VISIBILITY_MS,
  };

  const newPriority = TYPE_PRIORITY[notification.type];

  if (current) {
    const currentPriority = TYPE_PRIORITY[current.type];

    if (INTERRUPTIVE_TYPES.has(notification.type) && newPriority > currentPriority) {

      queue.unshift(current);
      current = notification;
      emit();
    } else {

      queue.push(notification);
    }
  } else {
    current = notification;
    emit();
  }
}

export function hideToast() {
  current = queue.shift() ?? null;
  emit();
}

export function getCurrentNotification(): AppNotification | null {
  return current;
}

export function subscribeNotifications(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
