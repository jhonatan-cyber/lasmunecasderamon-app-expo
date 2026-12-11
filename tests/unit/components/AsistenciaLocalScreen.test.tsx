import { cleanup, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ apiClientSafe: vi.fn() }));

vi.mock('@/api/client-safe', () => ({ apiClientSafe: h.apiClientSafe }));

vi.mock('expo-router', async () => {
  const ReactModule = await import('react');
  return {
    Stack: { Screen: () => null },
    useFocusEffect: (callback: () => void | (() => void)) =>
      ReactModule.useEffect(callback, [callback]),
    useRouter: () => ({ back: vi.fn() }),
  };
});

vi.mock('react-native', async () => {
  const ReactModule = await import('react');
  return {
    FlatList: ({ data, renderItem, ListHeaderComponent, ListEmptyComponent }: any) =>
      ReactModule.createElement(
        'div',
        null,
        ListHeaderComponent,
        data.length
          ? data.map((item: unknown, index: number) =>
              ReactModule.createElement(
                'div',
                { key: index },
                renderItem({ item }),
              ),
            )
          : ListEmptyComponent,
      ),
    RefreshControl: () => null,
    Dimensions: { get: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }) },
    Platform: { OS: 'ios', select: (options: any) => options?.ios ?? options?.default },
    StyleSheet: { create: (styles: unknown) => styles },
    Text: ({ children }: any) => ReactModule.createElement('span', null, children),
    TextInput: ({ onChangeText, accessibilityLabel, placeholderTextColor, ...props }: any) =>
      ReactModule.createElement('input', {
        ...props,
        'aria-label': accessibilityLabel,
        onChange: (event: { target: { value: string } }) => onChangeText?.(event.target.value),
      }),
    View: ({ children }: any) => ReactModule.createElement('div', null, children),
    Pressable: ({ children, ...props }: any) =>
      ReactModule.createElement('button', props, children),
    ScrollView: ({ children }: any) => ReactModule.createElement('div', null, children),
  };
});

vi.mock('expo-image', () => ({ Image: () => null }));
vi.mock('@expo/vector-icons/Ionicons', () => ({ default: () => null }));
vi.mock('@/hooks/useAccentColor', () => ({
  useAccentColor: () => ({
    accentColor: '#E11D48',
    accentOnSurface: '#FFFFFF',
    bg: '#000000',
    borderColor: '#333333',
    cardBg: '#111111',
    surfaceMuted: '#222222',
    textPrimary: '#FFFFFF',
    textSecondary: '#AAAAAA',
    semanticColors: {
      success: '#22C55E',
      successSurface: '#052E16',
      warning: '#F59E0B',
      warningSurface: '#2A1F05',
    },
  }),
}));
vi.mock('@/components/ui/PremiumHeader', () => ({
  PremiumHeader: ({ title, subtitle }: any) => (
    <header>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </header>
  ),
}));
vi.mock('@/components/ui/SkeletonLoader', () => ({ SkeletonLoader: () => null }));
vi.mock('@/components/ui/ErrorState', () => ({
  ErrorState: ({ title, message }: any) => <p>{title}: {message}</p>,
}));
vi.mock('@/components/ui/PremiumCalendar', () => ({
  PremiumCalendar: () => <div data-testid="calendario" />,
}));
vi.mock('@/components/ui/Tabs', () => ({
  Tabs: ({ tabs }: any) => (
    <nav>
      {tabs.map((tab: any) => (
        <span key={tab.key}>{tab.label}</span>
      ))}
    </nav>
  ),
}));
vi.mock('@/features/asistencia/components/AsistenciaDetailModal', () => ({
  AsistenciaDetailModal: () => null,
}));
vi.mock('@/utils/toast-lazy', () => ({ showToast: vi.fn() }));

import AsistenciaLocalScreen from '@/app/(app)/cajero/asistencia-local';

const marca = {
  id_usuario: 7,
  nombre_completo: 'Isabel Ríos',
  nick: 'isabel',
  rol: 'Garzón',
  hora: '08:30:00',
  estado: 1,
};

beforeEach(() => {
  h.apiClientSafe.mockReset();
  h.apiClientSafe.mockImplementation((endpoint: string) => {
    if (endpoint.startsWith('/attendance/today') || endpoint.startsWith('/attendance')) {
      return Promise.resolve({ success: true, data: [marca] });
    }
    return Promise.resolve({ success: true, data: [] });
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AsistenciaLocalScreen', () => {
  it('lista las marcas de hoy con su persona y su estado', async () => {
    render(<AsistenciaLocalScreen />);

    await waitFor(() => expect(screen.getByText('Isabel Ríos')).toBeTruthy());
    expect(screen.getByText('Asistencia en el local')).toBeTruthy();
    expect(screen.getByText('@isabel · Garzón')).toBeTruthy();
    expect(screen.getByText('Por pagar')).toBeTruthy();
    expect(screen.getByText('08:30')).toBeTruthy();
  });

  it('ofrece las pestañas de hoy e historial', async () => {
    render(<AsistenciaLocalScreen />);

    await waitFor(() => expect(screen.getByText('Hoy')).toBeTruthy());
    expect(screen.getByText('Historial')).toBeTruthy();
  });
});
