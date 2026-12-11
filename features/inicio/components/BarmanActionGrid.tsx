import { ActionGrid, type ActionGridItem } from "@/components/ui/ActionGrid";
import { useOutbox } from "@/hooks/useOutbox";
import { useAccentColor } from "@/hooks/useAccentColor";

interface BarmanActionGridProps {

  pendingTransfers?: number;

  mostrarServicios?: boolean;

  bloqueado?: boolean;
}

export const BarmanActionGrid = ({
  pendingTransfers = 0,
  mostrarServicios = true,
  bloqueado = false,
}: BarmanActionGridProps) => {
  const { pendingCount, failedCount, isOffline } = useOutbox();
  const { accentOnSurface, accentUi } = useAccentColor();
  const operacionesSinEnviar = pendingCount + failedCount;

  const actions: ActionGridItem[] = [
    {
      title: "BAR",
      description: "Stock y transferencias",
      icon: "beer",
      color: accentOnSurface,
      route: "/barman/bar",
      badge: pendingTransfers,
      badgeLabel: "transferencias sin confirmar",
    },
    {
      title: "PEDIDOS",
      description: "Realizar pedidos",
      icon: "basket",
      color: accentUi,
      route: "/barman/pedidos",
      bloqueoPorCaja: bloqueado,
    },
    ...(mostrarServicios
      ? [{
          title: "SERVICIOS",
          description: "Gestión de privados",
          icon: "bed" as const,
          color: accentOnSurface,
          route: "/barman/servicios",
          bloqueoPorCaja: bloqueado,
        }]
      : []),
    {
      title: "COVERS",
      description: "Entregar entradas del día",
      icon: "ticket-outline",
      color: accentOnSurface,
      route: "/barman/covers",
      bloqueoPorCaja: bloqueado,
    },
    {
      title: "COLACIONES",
      description: "Entregar el corto por turno",
      icon: "beer-outline",
      color: accentOnSurface,
      route: "/barman/colaciones",
      bloqueoPorCaja: bloqueado,
    },
    {
      title: "RESUMEN",
      description: "Calendario de actividad",
      icon: "stats-chart",
      color: accentOnSurface,
      route: "/barman/resumen",
    },

...(isOffline || operacionesSinEnviar > 0
      ? [
          {
            title: "PENDIENTES",
            description: "Operaciones sin enviar",
            icon: "cloud-offline" as const,
            color: accentOnSurface,
            route: "/barman/pendientes",
            badge: operacionesSinEnviar,
            badgeLabel: "operaciones sin enviar",
          },
        ]
      : []),
  ];

  return <ActionGrid actions={actions} />;
};
