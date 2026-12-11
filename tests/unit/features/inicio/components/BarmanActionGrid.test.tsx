import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BarmanActionGrid } from '@/features/inicio/components/BarmanActionGrid';

vi.mock('@/components/ui/ActionGrid', () => ({
  ActionGrid: ({ actions }: { actions: { title: string }[] }) => (
    <div>
      {actions.map((action) => (
        <div key={action.title}>{action.title}</div>
      ))}
    </div>
  ),
}));

vi.mock('@/hooks/useOutbox', () => ({
  useOutbox: () => ({ pendingCount: 0, failedCount: 0, isOffline: false }),
}));

vi.mock('@/hooks/useAccentColor', () => ({
  useAccentColor: () => ({ accentOnSurface: '#22C55E', accentUi: '#8B5CF6' }),
}));

afterEach(() => {
  cleanup();
});

describe('BarmanActionGrid', () => {
  it('muestra u oculta Servicios según la configuración', () => {
    const { rerender } = render(<BarmanActionGrid mostrarServicios />);

    expect(screen.getByText('SERVICIOS')).toBeDefined();

    rerender(<BarmanActionGrid mostrarServicios={false} />);

    expect(screen.queryByText('SERVICIOS')).toBeNull();
    expect(screen.getByText('BAR')).toBeDefined();
  });
});