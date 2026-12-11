import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StaffCallOverlay } from '@/components/shared/StaffCallOverlay';

const h = vi.hoisted(() => ({
  user: { id: 1, role: 'admin' },
  apiClientSafe: vi.fn(),
  eventListener: null as ((payload: any) => void) | null,
}));

// El componente pide las solicitudes al servicio, que usa apiClientSafe de
// '@/api/client-safe'.
vi.mock('@/api/client-safe', () => ({ apiClientSafe: h.apiClientSafe }));
vi.mock('@/store/authStore', () => ({
  useAuthStore: (selector: (state: { user: typeof h.user }) => unknown) =>
    selector({ user: h.user }),
}));
vi.mock('@/utils/eventBus', () => ({
  eventBus: {
    addListener: (_event: string, listener: (payload: any) => void) => {
      h.eventListener = listener;
      return { remove: vi.fn() };
    },
  },
}));
vi.mock('@/hooks/useAccentColor', () => ({
  useAccentColor: () => ({
    accentColor: '#E11D48',
    isDark: false,
    cardBg: '#FFFFFF',
    textPrimary: '#111111',
    textSecondary: '#666666',
    accentText: '#FFFFFF',
  }),
}));
vi.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: () => false }));
vi.mock('@/services/pushNotifications', () => ({ triggerNotificationEffects: vi.fn() }));
vi.mock('@/utils/haptics', () => ({ haptic: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/utils/toast-lazy', () => ({ showToast: vi.fn() }));
vi.mock('@expo/vector-icons/Ionicons', () => ({ default: () => null }));

const abierta = {
  id: 12,
  anfitriona_nick: 'Ana',
  roomName: 'N/A',
  assistanceType: 'Asistencia',
  timestamp: new Date().toISOString(),
};

beforeEach(() => {
  h.user = { id: 1, role: 'admin' };
  h.apiClientSafe.mockReset();
  h.apiClientSafe.mockResolvedValue({ success: true, notifications: [abierta] });
  h.eventListener = null;
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function esperarCargaInicial() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('StaffCallOverlay', () => {
  it('no carga solicitudes abiertas para administradores al entrar y conserva los avisos nuevos', async () => {
    render(<StaffCallOverlay />);
    await esperarCargaInicial();

    expect(h.apiClientSafe).not.toHaveBeenCalled();
    expect(screen.queryByText('SOLICITUD DE PERSONAL')).toBeNull();

    act(() => {
      h.eventListener?.({ type: 'staff_call', data: abierta });
    });

    expect(screen.getByText('SOLICITUD DE PERSONAL')).toBeTruthy();
  });

  it('sigue cargando solicitudes abiertas para cajeros', async () => {
    h.user = { id: 2, role: 'cajero' };
    render(<StaffCallOverlay />);
    await esperarCargaInicial();

    expect(h.apiClientSafe).toHaveBeenCalledWith('/notifications/pending', expect.anything());
    expect(screen.getByText('SOLICITUD DE PERSONAL')).toBeTruthy();
  });
});