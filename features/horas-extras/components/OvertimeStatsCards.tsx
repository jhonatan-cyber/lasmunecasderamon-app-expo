import { formatCurrency } from '@/utils/format';
import { MetricCards, type MetricCardItem } from '@/components/ui/MetricCards';
import { OvertimeRecord } from '@/features/horas-extras/types/overtimeTypes';

interface OvertimeStatsCardsProps {
  overtime: OvertimeRecord[];
}

export function OvertimeStatsCards({ overtime }: OvertimeStatsCardsProps) {
  const registros = overtime || [];
  const porCobrar = registros.filter((o) => Number(o.estado) === 1);
  const totalHoras = registros.reduce((acc, o) => acc + Number(o.hora || 0), 0);
  const totalAPagar = porCobrar.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const totalHorasPorCobrar = porCobrar.reduce((acc, o) => acc + Number(o.hora || 0), 0);
  const usuariosUnicos = new Set(registros.map((o) => o.usuario_id)).size;

  const items: MetricCardItem[] = [
    {
      key: 'pendiente',
      label: 'Total Pendiente',
      value: formatCurrency(totalAPagar),
      detail: `${porCobrar.length} registros · ${totalHorasPorCobrar.toFixed(1)} hrs`,
      color: '#10B981',
    },
    {
      key: 'horas',
      label: 'Total Horas',
      value: `${totalHoras.toFixed(1)} hrs`,
      detail: `${usuariosUnicos} personal`,
      color: '#F59E0B',
    },
  ];

  return (
    <MetricCards
      items={items}
      variant="grid"
      columns={2}
      style={{ paddingHorizontal: 16, marginTop: 16 }}
    />
  );
}
