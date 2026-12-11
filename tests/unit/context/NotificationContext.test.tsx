import React from 'react';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationProvider } from '@/context/NotificationContext';

const h = vi.hoisted(() => ({
  appStateListeners: [] as ((state: string) => void)[],
  instances: [] as { close: ReturnType<typeof vi.fn>; handlers: Record<string, (e?: unknown) => void> }[],
  handleNotificationEvent: vi.fn(),
  emitSseEvent: vi.fn(),
  emitResourceUpdatedEvents: vi.fn(),
  reconcileRealtimeState: vi.fn(),
  getQueryData: vi.fn(),
  setQueryData: vi.fn(),
  invalidateQueries: vi.fn(),
}));

vi.mock('react-native', () => ({
  AppState: {
    currentState: 'active',
    addEventListener: (_type: string, listener: (state: string) => void) => {
      h.appStateListeners.push(listener);
      return { remove: () => { h.appStateListeners = h.appStateListeners.filter(l => l !== listener); } };
    },
  },
}));

vi.mock('react-native-sse', () => {
  return {
    default: class FakeEventSource {
      close = vi.fn();
      handlers: Record<string, (e?: unknown) => void> = {};
      constructor() {
        h.instances.push(this);
      }
      addEventListener(type: string, handler: (e?: unknown) => void) {
        this.handlers[type] = handler;
      }
    },
  };
});

vi.mock('expo-router', () => ({ useRouter: () => ({ push: vi.fn() }) }));

vi.mock('@/api/base-url', () => ({
  API_URL: 'http://localhost:3000/api',
  BASE_URL: 'http://localhost:3000',
}));
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    getQueryData: h.getQueryData,
    setQueryData: h.setQueryData,
    invalidateQueries: h.invalidateQueries,
  }),
}));
vi.mock('@/services/configuraciones', () => ({
  CONFIGURACIONES_QUERY_KEY: ['configurations'],
  actualizarMostrarServicios: (configuraciones: { sistema?: Record<string, unknown> } | undefined, mostrarServicios: boolean) =>
    configuraciones
      ? {
          ...configuraciones,
          sistema: { ...configuraciones.sistema, mostrar_menu_servicios: mostrarServicios },
        }
      : configuraciones,
}));
vi.mock('@/store/authStore', () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ user: { id: 7, rol: 'cajero' } }),
}));
vi.mock('@/api/client', () => ({ API_URL: 'http://api.test' }));
vi.mock('@/api/token', () => ({
  ensureTokenInMemory: vi.fn(() => Promise.resolve('token')),
  refreshAccessToken: vi.fn(() => Promise.resolve(true)),
}));
vi.mock('@/services/connectivity', () => ({
  connectivity: {
    start: vi.fn(() => Promise.resolve('online')),
    subscribe: vi.fn(() => () => {}),
    isOffline: vi.fn(() => false),
  },
}));
vi.mock('@/services/pushNotifications', () => ({
  configureNotifications: vi.fn(),
  registerForPushNotificationsAsync: vi.fn(() => Promise.resolve(null)),
}));
vi.mock('@/utils/realtime', () => ({
  emitSseEvent: h.emitSseEvent,
  emitResourceUpdatedEvents: h.emitResourceUpdatedEvents,
  reconcileRealtimeState: h.reconcileRealtimeState,
  isSseControlEvent: vi.fn(() => false),
}));
vi.mock('@/context/notifications/handleServerEvent', () => ({
  handleNotificationEvent: h.handleNotificationEvent,
}));
vi.mock('@/context/notifications/systemNotifications', () => ({
  notifyInBackground: vi.fn(),
}));
vi.mock('@/components/ui/NotificationBanner', () => ({
  NotificationBanner: () => null,
}));

beforeEach(() => {
  h.appStateListeners = [];
  h.instances = [];
  h.handleNotificationEvent.mockClear();
  h.emitSseEvent.mockClear();
  h.emitResourceUpdatedEvents.mockClear();
  h.reconcileRealtimeState.mockClear();
  h.getQueryData.mockReset();
  h.setQueryData.mockReset();
  h.invalidateQueries.mockReset();
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

async function renderConnected() {
  render(
    <NotificationProvider>
      <div>contenido</div>
    </NotificationProvider>,
  );
  await waitFor(() => expect(h.instances).toHaveLength(1));
}

function emitAppState(state: string) {
  act(() => {
    for (const listener of [...h.appStateListeners]) listener(state);
  });
}

describe('NotificationContext: ciclo de vida del SSE según el estado de la app', () => {
  it('entrega al manejador el payload recibido por SSE', async () => {
    await renderConnected();
    const payload = { type: 'new_order', data: { id: 42, codigo: 'PED-42' } };

    act(() => {
      h.instances[0].handlers.message({ data: JSON.stringify(payload) });
    });

    expect(h.handleNotificationEvent).toHaveBeenCalledWith(
      payload,
      expect.objectContaining({ user: { id: 7, rol: 'cajero' } }),
    );
    expect(h.emitSseEvent).toHaveBeenCalledWith(payload);
  });

  it('actualiza en vivo la caché de configuraciones al recibir el SSE', async () => {
    h.getQueryData.mockReturnValue({ sistema: { mostrar_menu_servicios: true } });
    await renderConnected();

    act(() => {
      h.instances[0].handlers.message({
        data: JSON.stringify({
          type: 'configurations_updated',
          data: { mostrar_menu_servicios: false },
        }),
      });
    });

    expect(h.setQueryData).toHaveBeenCalledWith(
      ['configurations'],
      { sistema: { mostrar_menu_servicios: false } },
    );
    expect(h.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['configurations'] });
  });

  it('invalida la configuración completa para cualquier cambio de settings', async () => {
    h.getQueryData.mockReturnValue(undefined);
    await renderConnected();

    act(() => {
      h.instances[0].handlers.message({
        data: JSON.stringify({
          type: 'configurations_updated',
          data: { claves: ['facturacion.impuesto_iva'] },
        }),
      });
    });

    expect(h.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['configurations'] });
  });

  it('invalida los datos de todos los módulos al recibir una mutación genérica', async () => {
    const payload = { type: 'resource_updated', data: { module: 'quinchos' } };
    await renderConnected();

    act(() => {
      h.instances[0].handlers.message({ data: JSON.stringify(payload) });
    });

    expect(h.emitResourceUpdatedEvents).toHaveBeenCalledWith('quinchos', payload);
    expect(h.invalidateQueries).toHaveBeenCalledWith({ refetchType: 'active' });
  });

  it('reconcilia pantallas legadas si una mutación llega sin módulo', async () => {
    await renderConnected();

    act(() => {
      h.instances[0].handlers.message({
        data: JSON.stringify({ type: 'resource_updated' }),
      });
    });

    expect(h.reconcileRealtimeState).toHaveBeenCalledOnce();
    expect(h.invalidateQueries).toHaveBeenCalledWith({ refetchType: 'active' });
  });

  it('reconcilia las consultas y pantallas al abrir el SSE tras reconectar', async () => {
    await renderConnected();

    act(() => h.instances[0].handlers.open());

    expect(h.invalidateQueries).toHaveBeenCalledWith({ refetchType: 'active' });
    expect(h.reconcileRealtimeState).toHaveBeenCalledOnce();
  });

  it('invalida la configuración si aún no existe en la caché', async () => {
    h.getQueryData.mockReturnValue(undefined);
    await renderConnected();

    act(() => {
      h.instances[0].handlers.message({
        data: JSON.stringify({
          type: 'configurations_updated',
          data: { mostrar_menu_servicios: true },
        }),
      });
    });

    expect(h.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['configurations'] });
    expect(h.setQueryData).not.toHaveBeenCalled();
  });

  it('cierra la conexión al pasar a segundo plano', async () => {
    await renderConnected();

    emitAppState('background');

    expect(h.instances[0].close).toHaveBeenCalledTimes(1);
  });

  it('vuelve a conectar al regresar a primer plano', async () => {
    await renderConnected();
    emitAppState('background');
    h.instances[0].close.mockClear();

    emitAppState('active');

    await waitFor(() => expect(h.instances).toHaveLength(2));
  });

  it('no cierra la conexión con app inactiva transitoria', async () => {
    await renderConnected();

    emitAppState('inactive');

    expect(h.instances[0].close).not.toHaveBeenCalled();
  });
});
