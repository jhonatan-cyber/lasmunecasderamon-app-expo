import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CajeroActionGrid } from '@/features/inicio/components/CajeroActionGrid';
import { useIsAdmin } from '@/hooks/useIsAdmin';

vi.mock('react-native', () => ({
  AccessibilityInfo: { isReduceMotionEnabled: () => Promise.resolve(false), addEventListener: () => ({ remove: () => { } }) },
  StyleSheet: { create: (styles: unknown) => styles },
  View: ({ children }: any) => <div>{children}</div>,
  Text: ({ children }: any) => <div>{children}</div>,
  Dimensions: { get: () => ({ width: 390, height: 844 }) },
  Platform: { OS: 'ios', select: (obj: any) => obj?.ios ?? obj?.default },
  useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1 }),
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

vi.mock('@/hooks/useAccentColor', () => ({
  useAccentColor: () => ({
    accentColor: '#F97316',
    accentOnSurface: '#22C55E',
    accentUi: '#8B5CF6',
  }),
}));

vi.mock('@/hooks/useCajaAbierta', () => ({
  useCajaAbierta: () => ({ bloqueado: false }),
}));

vi.mock('@/hooks/useIsAdmin', () => ({ useIsAdmin: vi.fn() }));

vi.mock('@/components/shared/BloqueoPorCaja', () => ({
  BloqueoPorCaja: ({ children }: any) => <div>{children}</div>,
}));

vi.mock('@/components/shared/DashboardActionCard', () => ({
  DashboardActionCard: ({ title, color, borderColor, badge }: any) => (
    <div
      data-title={title}
      data-color={color}
      data-border-color={borderColor}
      data-badge={badge}
    >
      {title}
    </div>
  ),
}));

afterEach(() => {
  cleanup();
});

describe('CajeroActionGrid — tarjetas visibles según rol', () => {
  const TARJETAS_CAJERO = [
    'RESUMEN',
    'VENTAS',
    'SERVICIOS',
    'CAJA',
    'PEDIDOS',
    'CLIENTES',
  ];

  const TARJETAS_ADMIN = [
    'RESUMEN',
    'COMPRAS',
    'PAGOS',
    'ANTICIPOS',
    'HORAS EXTRAS',
    'CONFIGURACIÓN',
  ];

const TARJETAS_EN_TABBAR_ADMIN = [
    'ESTADO DE CAJA',
    'ASISTENCIA LOCAL',
    'VENTAS',
    'SERVICIOS',
  ];

  const TARJETAS_SOLO_CAJERO = [
    'CAJA',
    'PEDIDOS',
    'CLIENTES',
  ];

  it('muestra los módulos de administración para un administrador', () => {
    vi.mocked(useIsAdmin).mockReturnValue(true);

    render(<CajeroActionGrid />);

    TARJETAS_ADMIN.forEach((titulo) => {
      expect(screen.getByText(titulo)).toBeDefined();
    });
    TARJETAS_SOLO_CAJERO.forEach((titulo) => {
      expect(screen.queryByText(titulo)).toBeNull();
    });
  });

  it('no repite en Inicio las rutas que ya están en el tab bar del admin', () => {
    vi.mocked(useIsAdmin).mockReturnValue(true);

    render(<CajeroActionGrid />);

    TARJETAS_EN_TABBAR_ADMIN.forEach((titulo) => {
      expect(screen.queryByText(titulo)).toBeNull();
    });
  });

  it.each([
    { esAdmin: true, tarjetaRestante: 'PAGOS' },
    { esAdmin: false, tarjetaRestante: 'VENTAS' },
  ])('oculta Servicios sin quitar otras tarjetas para $esAdmin', ({ esAdmin, tarjetaRestante }) => {
    vi.mocked(useIsAdmin).mockReturnValue(esAdmin);

    render(<CajeroActionGrid mostrarServicios={false} />);

    expect(screen.queryByText('SERVICIOS')).toBeNull();
    expect(screen.getByText(tarjetaRestante)).toBeDefined();
  });

  it('quita Compras del menú cuando ocupa el tab bar (Servicios deshabilitado)', () => {
    vi.mocked(useIsAdmin).mockReturnValue(true);

    render(<CajeroActionGrid mostrarServicios={false} />);

    expect(screen.queryByText('COMPRAS')).toBeNull();
    expect(screen.getByText('ANTICIPOS')).toBeDefined();
  });

  it('muestra todas las tarjetas del cajero (sin CONFIGURACIÓN) para un no administrador', () => {
    vi.mocked(useIsAdmin).mockReturnValue(false);

    render(<CajeroActionGrid />);

    TARJETAS_CAJERO.forEach((titulo) => {
      expect(screen.getByText(titulo)).toBeDefined();
    });
    expect(screen.queryByText('CONFIGURACIÓN')).toBeNull();

    expect(screen.queryByText('ENTRADAS')).toBeNull();
  });

  it('oculta las tarjetas FINANCIERO y ANALÍTICAS para el cajero', () => {
    vi.mocked(useIsAdmin).mockReturnValue(false);

    render(<CajeroActionGrid />);

    expect(screen.queryByText('FINANCIERO')).toBeNull();
    expect(screen.queryByText('ANALÍTICAS')).toBeNull();
  });

  it('usa iconos de distintos colores', () => {
    vi.mocked(useIsAdmin).mockReturnValue(false);

    render(<CajeroActionGrid />);

    const ventas = screen.getByText('VENTAS').closest('[data-title="VENTAS"]');
    const servicios = screen.getByText('SERVICIOS').closest('[data-title="SERVICIOS"]');

    expect(ventas?.getAttribute('data-color')).toBe('#22C55E');
    expect(servicios?.getAttribute('data-color')).toBe('#F97316');
  });

  it('no repite en PEDIDOS el contador que ya muestra la campana del encabezado', () => {
    vi.mocked(useIsAdmin).mockReturnValue(false);

    render(<CajeroActionGrid />);

    const pedidos = screen.getByText('PEDIDOS').closest('[data-title="PEDIDOS"]');

    expect(pedidos?.getAttribute('data-badge')).toBeNull();
  });

  it('muestra el contador de anticipos por entregar al administrador', () => {
    vi.mocked(useIsAdmin).mockReturnValue(true);

    render(<CajeroActionGrid pendingAdvances={2} />);

    const anticipos = screen
      .getByText('ANTICIPOS')
      .closest('[data-title="ANTICIPOS"]');

    expect(anticipos?.getAttribute('data-badge')).toBe('2');
  });
});
