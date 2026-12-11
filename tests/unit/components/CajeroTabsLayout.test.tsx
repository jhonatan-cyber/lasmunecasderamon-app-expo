import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CajeroTabsLayout from '@/app/(app)/cajero/(tabs)/_layout';
import { useIsAdmin } from '@/hooks/useIsAdmin';

vi.mock('expo-router', () => {
  const Tabs: any = ({ children }: any) => <div>{children}</div>;
  Tabs.Screen = ({ name, options }: any) => (
    <div>{`${name}:${options?.href === null ? 'oculto' : 'visible'}`}</div>
  );
  return { Tabs };
});

vi.mock('@expo/vector-icons/Ionicons', () => ({
  default: () => null,
}));

vi.mock('@/components/ui/PremiumTabBar', () => ({
  PremiumTabBar: () => null,
}));

vi.mock('@/components/shared/ProfileEditModal', () => ({
  default: () => null,
}));

vi.mock('@/hooks/useIsAdmin', () => ({ useIsAdmin: vi.fn() }));

const mocks = vi.hoisted(() => ({ useQuery: vi.fn() }));

vi.mock('@tanstack/react-query', () => ({ useQuery: mocks.useQuery }));

vi.mock('@/services/configuraciones', () => ({
  configuracionesQueryOptions: {},
  mostrarServiciosEnMenu: (
    configuraciones: { sistema?: { mostrar_menu_servicios?: boolean } } | undefined,
    pendiente: boolean,
  ) => configuraciones?.sistema?.mostrar_menu_servicios ?? !pendiente,
}));

afterEach(() => {
  cleanup();
});

describe('CajeroTabsLayout — pestañas visibles según rol', () => {
  beforeEach(() => {
    mocks.useQuery.mockReset();
    mocks.useQuery.mockReturnValue({
      data: { sistema: { mostrar_menu_servicios: true } },
      isPending: false,
    });
  });

  it('muestra caja, ventas, servicios y asistencia local al administrador', () => {
    vi.mocked(useIsAdmin).mockReturnValue(true);

    render(<CajeroTabsLayout />);

    expect(screen.getByText('asistencia:oculto')).toBeDefined();
    expect(screen.getByText('anticipos:oculto')).toBeDefined();
    expect(screen.getByText('propinas:oculto')).toBeDefined();
    expect(screen.getByText('extras:oculto')).toBeDefined();
    expect(screen.getByText('caja:visible')).toBeDefined();
    expect(screen.getByText('ventas:visible')).toBeDefined();
    expect(screen.getByText('servicios:visible')).toBeDefined();
    expect(screen.getByText('compras:oculto')).toBeDefined();
    expect(screen.getByText('asistencia-local:visible')).toBeDefined();
    expect(screen.getByText('index:visible')).toBeDefined();
  });

  it('cambia Servicios por Compras cuando la opción está deshabilitada', () => {
    mocks.useQuery.mockReturnValue({
      data: { sistema: { mostrar_menu_servicios: false } },
      isPending: false,
    });
    vi.mocked(useIsAdmin).mockReturnValue(true);

    render(<CajeroTabsLayout />);

    expect(screen.getByText('servicios:oculto')).toBeDefined();
    expect(screen.getByText('compras:visible')).toBeDefined();

    expect(screen.getByText('caja:visible')).toBeDefined();
    expect(screen.getByText('ventas:visible')).toBeDefined();
    expect(screen.getByText('asistencia-local:visible')).toBeDefined();
    expect(screen.getByText('index:visible')).toBeDefined();
  });

  it('mantiene las pestañas del personal y oculta las del admin para un cajero', () => {
    vi.mocked(useIsAdmin).mockReturnValue(false);

    render(<CajeroTabsLayout />);

    expect(screen.getByText('asistencia:visible')).toBeDefined();
    expect(screen.getByText('anticipos:visible')).toBeDefined();
    expect(screen.getByText('propinas:visible')).toBeDefined();
    expect(screen.getByText('extras:visible')).toBeDefined();
    expect(screen.getByText('index:visible')).toBeDefined();
    expect(screen.getByText('caja:oculto')).toBeDefined();
    expect(screen.getByText('ventas:oculto')).toBeDefined();
    expect(screen.getByText('servicios:oculto')).toBeDefined();
    expect(screen.getByText('compras:oculto')).toBeDefined();
    expect(screen.getByText('asistencia-local:oculto')).toBeDefined();
  });
});
