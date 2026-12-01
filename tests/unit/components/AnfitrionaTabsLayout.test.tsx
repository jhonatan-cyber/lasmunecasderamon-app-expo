import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AnfitrionaTabsLayout from '@/app/(app)/anfitriona/(tabs)/_layout';

const mocks = vi.hoisted(() => ({ useQuery: vi.fn() }));

vi.mock('@tanstack/react-query', () => ({ useQuery: mocks.useQuery }));

vi.mock('@/services/configuraciones', () => ({
  configuracionesQueryOptions: {},
  mostrarServiciosEnMenu: (
    configuraciones: { sistema?: { mostrar_menu_servicios?: boolean } } | undefined,
    pendiente: boolean,
  ) => configuraciones?.sistema?.mostrar_menu_servicios ?? !pendiente,
}));

vi.mock('expo-router', () => {
  const Tabs = Object.assign(
    ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
    {
      Screen: ({ name, options }: { name: string; options?: { href?: string | null } }) => (
        <div>{`${name}:${options?.href === null ? 'oculto' : 'visible'}`}</div>
      ),
    },
  );
  return { Tabs };
});

vi.mock('@expo/vector-icons/Ionicons', () => ({ default: () => null }));

vi.mock('react-native', () => ({
  View: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/hooks/useAccentColor', () => ({ useAccentColor: () => ({ bg: '#111111' }) }));
vi.mock('@/components/ui/PremiumTabBar', () => ({ PremiumTabBar: () => null }));
vi.mock('@/components/shared/ProfileEditModal', () => ({ default: () => null }));
vi.mock('@/components/shared/RegistroAsistenciaModal', () => ({ RegistroAsistenciaModal: () => null }));

afterEach(() => {
  cleanup();
});

describe('AnfitrionaTabsLayout', () => {
  beforeEach(() => {
    mocks.useQuery.mockReset();
  });

  it('oculta Servicios cuando está desactivado', () => {
    mocks.useQuery.mockReturnValue({
      data: { sistema: { mostrar_menu_servicios: false } },
      isPending: false,
    });

    render(<AnfitrionaTabsLayout />);

    expect(screen.getByText('servicios:oculto')).toBeDefined();
  });

  it('mantiene Servicios visible cuando está activado', () => {
    mocks.useQuery.mockReturnValue({
      data: { sistema: { mostrar_menu_servicios: true } },
      isPending: false,
    });

    render(<AnfitrionaTabsLayout />);

    expect(screen.getByText('servicios:visible')).toBeDefined();
  });
});