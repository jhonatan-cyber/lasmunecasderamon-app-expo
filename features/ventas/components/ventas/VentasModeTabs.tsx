import { Tabs } from '@/components/ui/Tabs';
import { ClosedCajasStrip } from '@/features/ventas/components/ventas/ClosedCajasStrip';
import type { ClosedCajaItem, VentasState } from '@/types/ventas';

type AdminView = 'hoy' | 'historial';

interface VentasModeTabsProps {
  esAdmin: boolean;
  adminView: AdminView;
  activeTab: VentasState['activeTab'];
  activeVentaCount: number;
  closedCajas: ClosedCajaItem[];
  selectedCajaId: string | null;
  onAdminViewChange: (view: AdminView) => void;
  onActiveTabChange: (tab: VentasState['activeTab']) => void;
  onSelectCaja: (cajaId: string | null) => void;
  accentColor: string;
  accentText: string;
  cardBg: string;
  textSecondary: string;
  borderColor: string;
  isTablet: boolean;
  isDark: boolean;
}

export function VentasModeTabs({
  esAdmin,
  adminView,
  activeTab,
  activeVentaCount,
  closedCajas,
  selectedCajaId,
  onAdminViewChange,
  onActiveTabChange,
  onSelectCaja,
  accentColor,
  accentText,
  cardBg,
  textSecondary,
  borderColor,
  isTablet,
  isDark,
}: VentasModeTabsProps) {
  const cajaHoySubTabs = [
    { key: 'historial' as const, label: 'Listado de Ventas' },
    {
      key: 'proceso' as const,
      label: 'Ventas con Habitación',
      count: activeVentaCount || undefined,
    },
  ];

  return esAdmin ? (
    <>
      <Tabs
        variant="pills"
        tabs={[
          { key: 'hoy', label: 'Ventas hoy' },
          {
            key: 'historial',
            label: 'Historial',
            count: closedCajas.length || undefined,
          },
        ]}
        activeKey={adminView}
        onChange={onAdminViewChange}
        accentColor={accentColor}
        accentText={accentText}
        cardBg={cardBg}
        textSecondary={textSecondary}
        borderColor={borderColor}
        isTablet={isTablet}
        style={{ marginTop: 15, gap: 12 }}
      />

      {adminView === 'hoy' ? (
        <Tabs
          variant="segmented"
          tabs={cajaHoySubTabs}
          activeKey={activeTab}
          onChange={onActiveTabChange}
          accentColor={accentColor}
          accentText={accentText}
          cardBg={cardBg}
          textSecondary={textSecondary}
          borderColor={borderColor}
          isTablet={isTablet}
          isDark={isDark}
          style={{ marginTop: 8 }}
        />
      ) : (
        <ClosedCajasStrip
          closedCajas={closedCajas}
          selectedCajaId={selectedCajaId}
          onSelectCaja={onSelectCaja}
        />
      )}
    </>
  ) : (
    <Tabs
      variant="pills"
      tabs={cajaHoySubTabs}
      activeKey={activeTab}
      onChange={onActiveTabChange}
      accentColor={accentColor}
      accentText={accentText}
      cardBg={cardBg}
      textSecondary={textSecondary}
      borderColor={borderColor}
      isTablet={isTablet}
      style={{ marginTop: 15, gap: 12 }}
    />
  );
}