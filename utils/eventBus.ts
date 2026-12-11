

import logger from './logger';

type Listener = (...args: any[]) => void;

interface Subscription {
  remove: () => void;
}

class EventBus {
  private listeners = new Map<string, Set<Listener>>();

addListener(event: string, listener: Listener): Subscription {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);

    return {
      remove: () => {
        this.listeners.get(event)?.delete(listener);
      },
    };
  }

emit(event: string, ...args: any[]): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;

for (const listener of [...set]) {
      try {
        listener(...args);
      } catch (err) {

logger.captureException(err, { context: `EventBus:${event}` });
      }
    }
  }

removeAllListeners(event?: string): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}

export const eventBus = new EventBus();

export default eventBus;
