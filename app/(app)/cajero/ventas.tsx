import VentasScreen from '@/features/ventas/screens/VentasScreen';

export default function CajeroVentasRoute({ hideBack }: { hideBack?: boolean }) {
  return <VentasScreen hideBack={hideBack} />;
}