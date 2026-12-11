import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PremiumHeaderActions } from '@/components/ui/PremiumHeaderActions';
import { useAuthStore } from '@/store/authStore';

vi.mock('react-native', () => ({
  AccessibilityInfo: { isReduceMotionEnabled: () => Promise.resolve(false), addEventListener: () => ({ remove: () => { } }) },
  Dimensions: { get: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }) },

  Platform: { OS: 'web' },
  Appearance: { setColorScheme: vi.fn() },
  Pressable: ({ children, onPress }: any) => (
    <button onClick={onPress}>{children}</button>
  ),
  StyleSheet: { create: (styles: unknown) => styles },
  Text: ({ children }: any) => <span>{children}</span>,
  View: ({ children }: any) => <div>{children}</div>,
  useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1 }),
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

vi.mock('@expo/vector-icons/Ionicons', () => ({
  default: ({ name }: any) => <span>{name}</span>,
}));

vi.mock('@/hooks/useAccentColor', () => ({
  useAccentColor: () => ({ isDark: false }),
}));

vi.mock('@/components/shared/BiometricEnrollmentModal', () => ({
  BiometricEnrollmentModal: () => null,
}));

const renderHeader = () =>
  render(
    <PremiumHeaderActions
      showAlert={vi.fn()}
      profilePath="/cajero/perfil"
      onQRScannerPress={vi.fn()}
    />,
  );

const setSession = (role: string) => {
  useAuthStore.setState({
    user: { id: 1, role } as any,
    biometricoFacialEnrolled: false,
  });
};

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null });
});

describe('PremiumHeaderActions — acciones del header según rol', () => {
  it('muestra la campana y oculta asistencia (QR), personal y enrolar para un administrador', () => {
    setSession('administrador');

    renderHeader();

    expect(screen.getByText('notifications-outline')).toBeDefined();
    expect(screen.queryByText('qr-code')).toBeNull();
    expect(screen.queryByText('people')).toBeNull();
    expect(screen.queryByText('finger-print')).toBeNull();
  });

  it('mantiene campana y enrolar para un cajero sin mostrar personal', () => {
    setSession('cajero');

    renderHeader();

    expect(screen.getByText('notifications-outline')).toBeDefined();
    expect(screen.queryByText('people')).toBeNull();
    expect(screen.getByText('finger-print')).toBeDefined();
  });

  it('mantiene el escáner de asistencia (QR) para roles no administradores', () => {
    setSession('anfitriona');

    renderHeader();

    expect(screen.getByText('qr-code')).toBeDefined();
  });
});
