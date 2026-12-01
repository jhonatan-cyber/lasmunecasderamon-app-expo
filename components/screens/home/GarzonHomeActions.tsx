import { ActionGrid, type ActionGridItem } from "@/components/ui/ActionGrid";
import { rutaExigeCajaAbierta } from "@/utils/cajaGate";
import { useAccentColor } from '@/hooks/useAccentColor';

interface GarzonHomeActionsProps {
  bloqueado: boolean;
  accentColor: string;
  mostrarServicios?: boolean;
  onOpenPedidos: () => void;
  onOpenServicios: () => void;
  onOpenEntradas: () => void;
  onOpenResumen: () => void;
  /** Pedidos en cola o en curso en el salón. */
  pendingOrders?: number;
}

export function GarzonHomeActions({
  bloqueado,
  accentColor,
  mostrarServicios = true,
  onOpenPedidos,
  onOpenServicios,
  onOpenEntradas,
  onOpenResumen,
  pendingOrders = 0,
}: GarzonHomeActionsProps) {
    const { accentOnSurface, accentColor: themeAccentColor, accentUi } = useAccentColor();
    const actions: ActionGridItem[] = [
      {
        title: "PEDIDOS",
        description: "Gestión de comandas",
        icon: "beer",
        color: accentOnSurface,
        onPress: onOpenPedidos,
        bloqueoPorCaja: bloqueado && rutaExigeCajaAbierta("/garzon/pedidos"),
        badge: pendingOrders,
        badgeLabel: "pedidos por entregar",
      },
      ...(mostrarServicios
        ? [{
            title: "SERVICIOS",
            description: "Atenciones activas",
            icon: "bed" as const,
            color: accentOnSurface,
            onPress: onOpenServicios,
            bloqueoPorCaja: bloqueado && rutaExigeCajaAbierta("/garzon/servicios"),
          }]
        : []),
      {
        title: "ENTRADAS",
        description: "Cobro en la puerta",
        icon: "ticket-outline",
        color: themeAccentColor,
        onPress: onOpenEntradas,
        bloqueoPorCaja: bloqueado && rutaExigeCajaAbierta("/garzon/entradas"),
      },
      {
        title: "RESUMEN",
        description: "Total, reportes y calendario",
        icon: "stats-chart",
        color: accentUi,
        onPress: onOpenResumen,
      },
    ];

    return <ActionGrid actions={actions} />;
}
