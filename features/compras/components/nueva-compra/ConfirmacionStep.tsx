import { Text, View } from 'react-native';

import { formatCurrency, safeNumber } from '@/utils/format';

import { styles } from './styles';
import type { LineaCompra, MetodoPago } from '@/features/compras/types/nueva-compra';

interface ConfirmacionStepProps {
  lineas: LineaCompra[];
  proveedor: string;
  telefono: string;
  observaciones: string;
  metodoPago: MetodoPago;
  total: number;
  cardBg: string;
  borderColor: string;
  textPrimary: string;
  textSecondary: string;
  accentOnSurface: string;
}

export function ConfirmacionStep({
  lineas,
  proveedor,
  telefono,
  observaciones,
  metodoPago,
  total,
  cardBg,
  borderColor,
  textPrimary,
  textSecondary,
  accentOnSurface,
}: ConfirmacionStepProps) {
  const metodoLabel =
    ({ efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta' })[metodoPago] ??
    metodoPago;
  return (
    <>
      <View style={[styles.section, { backgroundColor: cardBg, borderColor }]}>
        <Text style={[styles.sectionTitle, { color: textSecondary }]}>ÍTEMS DE LA COMPRA</Text>
        {lineas.map(linea => (
          <View key={linea.presentacion_id} style={[styles.confirmRow, { borderTopColor: borderColor }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.lineName, { color: textPrimary }]} numberOfLines={2}>
                {linea.producto_nombre}
              </Text>
              <Text style={[styles.lineMeta, { color: textSecondary }]}>
                {linea.presentacion_nombre} · {safeNumber(linea.cantidad)} × {formatCurrency(safeNumber(linea.precio_compra))}
              </Text>
              {linea.fecha_vencimiento ? (
                <Text style={[styles.lineMeta, { color: textSecondary }]}>
                  Vence {linea.fecha_vencimiento}
                </Text>
              ) : null}
            </View>
            <Text style={[styles.confirmSubtotal, { color: textPrimary }]}>
              {formatCurrency(safeNumber(linea.cantidad) * safeNumber(linea.precio_compra))}
            </Text>
          </View>
        ))}
      </View>

      <View style={[styles.section, { backgroundColor: cardBg, borderColor }]}>
        <Text style={[styles.sectionTitle, { color: textSecondary }]}>DATOS DE LA COMPRA</Text>
        <TextoInfo label="Proveedor" value={proveedor || 'Sin proveedor'} textPrimary={textPrimary} textSecondary={textSecondary} />
        {telefono ? (
          <TextoInfo label="Teléfono" value={telefono} textPrimary={textPrimary} textSecondary={textSecondary} />
        ) : null}
        <TextoInfo label="Método de pago" value={metodoLabel} textPrimary={textPrimary} textSecondary={textSecondary} />
        {observaciones ? (
          <TextoInfo label="Descripción" value={observaciones} textPrimary={textPrimary} textSecondary={textSecondary} />
        ) : null}
        <View style={[styles.subtotalRow, { borderTopColor: borderColor }]}>
          <Text style={[styles.fieldLabel, { color: textSecondary }]}>TOTAL</Text>
          <Text style={[styles.totalValue, { color: accentOnSurface }]}>{formatCurrency(total)}</Text>
        </View>
      </View>
      <Text style={[styles.hint, { color: textSecondary }]}>
        Al registrar, el stock ingresa a bodega y se generan los códigos por unidad.
      </Text>
    </>
  );
}

function TextoInfo({
  label,
  value,
  textPrimary,
  textSecondary,
}: {
  label: string;
  value: string;
  textPrimary: string;
  textSecondary: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.fieldLabel, { color: textSecondary }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: textPrimary }]}>{value}</Text>
    </View>
  );
}
