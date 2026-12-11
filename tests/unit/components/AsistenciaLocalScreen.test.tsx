import { cleanup, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AsistenciaLocalScreen from '@/app/(app)/cajero/asistencia-local';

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
  };
});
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
vi.mock('@/components/ui/ErrorState', () => ({ ErrorState: ({ title, message }: any) => <p>{title}: {message}</p> }));

const summary = {
  id_usuario: 7,
  nombre_completo: 'Isabel Ríos',
  nick: 'isabel',
  rol: 'Garzón',
  total_asistencias: 12,
  sueldo_total: 180000,
  aporte_total: 18000,
  descuento_total: 5000,
  total_final: 157000,
};

beforeEach(() => {
  h.apiClientSafe.mockReset();
  h.apiClientSafe.mockImplementation((endpoint: string) => {
    if (endpoint === '/attendance') {
      return Promise.resolve({ success: true, data: [summary] });
    }
    if (endpoint === '/attendance/stats') {
      return Promise.resolve({
        success: true,
        data: [{ total: 15, presentes: 12, ausentes: 3, porcentajeAsistencia: 80 }],
      });
    }
    return Promise.resolve({ success: true, data: [] });
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AsistenciaLocalScreen', () => {
  it('carga el resumen del dashboard y lista los totales por persona', async () => {
    render(<AsistenciaLocalScreen />);

    await waitFor(() => {
      expect(h.apiClientSafe).toHaveBeenCalledWith('/attendance', expect.anything());
      expect(h.apiClientSafe).toHaveBeenCalledWith('/attendance/stats', expect.anything());
    });

    expect(await screen.findByText('Isabel Ríos')).toBeTruthy();
    expect(screen.getByText('12 días')).toBeTruthy();
    expect(screen.getByText((_, element) => element?.textContent === 'Total $157.000')).toBeTruthy();
    expect(screen.getByText('80% tasa de asistencia')).toBeTruthy();
    expect(screen.getByText('20% tasa de inasistencia')).toBeTruthy();
  });
});