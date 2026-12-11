import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';

import { BASE_URL } from '@/api/base-url';
import { formatCurrency, safeNumber } from '@/utils/format';

import { FechaField } from './Campo';
import { styles } from './styles';
import type { CampoFecha, CampoLinea, LineaCompra } from '@/features/compras/types/nueva-compra';

interface LineaCardProps {
  linea: LineaCompra;
  onQuitar: (id: string) => void;
  onAjustar: (id: string, delta: number) => void;
  onCampo: (id: string, campo: CampoLinea, valor: string) => void;
  onAbrirFecha: (id: string, campo: CampoFecha) => void;
  accentColor: string;
  accentOnSurface: string;
  bg: string;
  surfaceMuted: string;
  borderColor: string;
  errorColor: string;
  textPrimary: string;
  textSecondary: string;
}

export function LineaCard({
  linea,
  onQuitar,
  onAjustar,
  onCampo,
  onAbrirFecha,
  accentColor,
  accentOnSurface,
  bg,
  surfaceMuted,
  borderColor,
  errorColor,
  textPrimary,
  textSecondary,
}: LineaCardProps) {

const [fechasAbiertas, setFechasAbiertas] = useState(() => !linea.fecha_vencimiento);
  const faltaVencimiento = !linea.fecha_vencimiento;
  const cantidad = safeNumber(linea.cantidad);
  const subtotal = cantidad * safeNumber(linea.precio_compra);

  return (
    <View style={[styles.lineCard, { backgroundColor: bg, borderColor }]}>
      <View style={styles.lineHeader}>
        <Image
          source={{
            uri:
              linea.foto && linea.foto !== 'default.png'
                ? `${BASE_URL}/api/images/products/${encodeURIComponent(linea.foto)}`
                : `${BASE_URL}/api/images/products/default.png`,
          }}
          style={[styles.linePhoto, { backgroundColor: surfaceMuted }]}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.lineName, { color: textPrimary }]} numberOfLines={2}>
            {linea.producto_nombre}
          </Text>
          <Text style={[styles.lineMeta, { color: textSecondary }]} numberOfLines={1}>
            {linea.presentacion_nombre}
          </Text>
        </View>
        <Pressable
          onPress={() => onQuitar(linea.presentacion_id)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Quitar ${linea.producto_nombre}`}
        >
          <Ionicons name="trash-outline" size={20} color="#EF4444" />
        </Pressable>
      </View>

      <View style={styles.lineControls}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.fieldLabel, { color: textSecondary }]}>Cantidad</Text>
          <View style={[styles.stepper, { borderColor }]}>
            <Pressable
              onPress={() => onAjustar(linea.presentacion_id, -1)}
              disabled={cantidad <= 1}
              style={styles.stepperBtn}
              accessibilityRole="button"
              accessibilityLabel="Disminuir cantidad"
            >
              <Ionicons name="remove" size={18} color={cantidad <= 1 ? textSecondary : textPrimary} />
            </Pressable>
            <TextInput
              value={linea.cantidad}
              onChangeText={text => onCampo(linea.presentacion_id, 'cantidad', text)}
              keyboardType="numeric"
              style={[styles.stepperInput, { color: textPrimary }]}
              accessibilityLabel={`Cantidad de ${linea.producto_nombre}`}
            />
            <Pressable
              onPress={() => onAjustar(linea.presentacion_id, 1)}
              disabled={cantidad >= 1000}
              style={styles.stepperBtn}
              accessibilityRole="button"
              accessibilityLabel="Aumentar cantidad"
            >
              <Ionicons name="add" size={18} color={cantidad >= 1000 ? textSecondary : textPrimary} />
            </Pressable>
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.fieldLabel, { color: textSecondary }]}>Precio unitario</Text>
          <View style={[styles.priceWrap, { backgroundColor: surfaceMuted, borderColor }]}>
            <Text style={[styles.pricePrefix, { color: textSecondary }]}>$</Text>
            <TextInput
              value={linea.precio_compra}
              onChangeText={text => onCampo(linea.presentacion_id, 'precio_compra', text)}
              keyboardType="numeric"
              style={[styles.priceInput, { color: textPrimary }]}
              accessibilityLabel={`Precio unitario de ${linea.producto_nombre}`}
            />
          </View>
        </View>
      </View>

      <Pressable
        onPress={() => setFechasAbiertas(prev => !prev)}
        style={styles.fechasToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: fechasAbiertas }}
        accessibilityLabel="Fechas de lote"
      >
        <Ionicons
          name={fechasAbiertas ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={faltaVencimiento ? errorColor : textSecondary}
        />
        <Text
          style={[styles.fechasToggleText, { color: faltaVencimiento ? errorColor : textSecondary }]}
          numberOfLines={1}
        >
          Fechas de lote{' '}
          {linea.fecha_vencimiento ? `· vence ${linea.fecha_vencimiento}` : '· obligatorio'}
        </Text>
      </Pressable>

      {fechasAbiertas && (
        <View style={styles.fechasBlock}>
          <View style={styles.fechasGrid}>
            <View style={styles.fechasCol}>
              <FechaField
                label="Elaboración"
                value={linea.fecha_elaboracion}
                placeholder="AAAA-MM-DD"
                onPress={() => onAbrirFecha(linea.presentacion_id, 'fecha_elaboracion')}
                accessibilityLabel="Fecha de elaboración"
                borderColor={borderColor}
                surfaceMuted={surfaceMuted}
                textPrimary={textPrimary}
                textSecondary={textSecondary}
                errorColor={errorColor}
              />
            </View>
            <View style={styles.fechasCol}>
              <Text style={[styles.fieldLabel, { color: textSecondary }]} numberOfLines={1}>
                Duración (meses)
              </Text>
              <TextInput
                value={linea.duracion_meses}
                onChangeText={text => onCampo(linea.presentacion_id, 'duracion_meses', text)}
                placeholder="6"
                placeholderTextColor={textSecondary}
                keyboardType="numeric"
                maxLength={4}
                style={[styles.fieldInput, { backgroundColor: surfaceMuted, borderColor, color: textPrimary }]}
                accessibilityLabel="Duración en meses"
              />
            </View>
          </View>

          <View style={styles.fechasRow}>
            <FechaField
              label="Vencimiento"
              required
              value={linea.fecha_vencimiento}
              placeholder="AAAA-MM-DD"
              onPress={() => onAbrirFecha(linea.presentacion_id, 'fecha_vencimiento')}
              accessibilityLabel="Fecha de vencimiento"
              borderColor={borderColor}
              surfaceMuted={surfaceMuted}
              textPrimary={textPrimary}
              textSecondary={textSecondary}
              errorColor={errorColor}
              error={faltaVencimiento}
            />
          </View>

          <Text style={[styles.fechasAyuda, { color: textSecondary }]}>
            Toca cada campo para elegir la fecha. Si indicas elaboración y duración, el vencimiento
            se calcula solo.
          </Text>
        </View>
      )}

      <View style={[styles.subtotalRow, { borderTopColor: borderColor }]}>
        <Text style={[styles.fieldLabel, { color: textSecondary }]}>Subtotal</Text>
        <Text style={[styles.subtotalValue, { color: textPrimary }]}>{formatCurrency(subtotal)}</Text>
      </View>
    </View>
  );
}
