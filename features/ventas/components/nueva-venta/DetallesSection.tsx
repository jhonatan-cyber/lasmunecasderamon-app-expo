import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { StyleProp, ViewStyle } from "react-native";

import { CollapsibleSection } from "@/features/ventas/components/nueva-venta/CollapsibleSection";
import { TimeSelector } from "@/components/ui/TimeSelector";
import { styles } from "@/features/ventas/components/nueva-venta/styles";
import { FontFamily } from "@/constants/fonts";

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  fontSize: number;
  borderRadius: number;
  padding: number;
  spacing: number;
  accentColor: string;
  accentOnSurface: string;
  textPrimary: string;
  textSecondary: string;
  borderColor: string;
  cardBg: string;
  selectorBtnStyle: StyleProp<ViewStyle>;
  servicioId?: string;
  servicioNombre?: string;
  hasCommissionItem: boolean;
  selectedHabitacion: any;
  selectedTime: any;
  selectedCliente: any;
  onOpenRoomModal: () => void;
  onOpenClientModal: () => void;
  onTimeChange: (tiempo: any) => void;
}

export function DetallesSection({
  collapsed,
  onToggle,
  fontSize,
  borderRadius,
  padding,
  spacing,
  accentColor,
  accentOnSurface,
  textPrimary,
  textSecondary,
  borderColor,
  cardBg,
  selectorBtnStyle,
  servicioId,
  servicioNombre,
  hasCommissionItem,
  selectedHabitacion,
  selectedTime,
  selectedCliente,
  onOpenRoomModal,
  onOpenClientModal,
  onTimeChange,
}: Props) {
  return (
    <CollapsibleSection
      title="2. Detalles de la Venta"
      collapsed={collapsed}
      onToggle={onToggle}
      fontSize={fontSize}
      borderRadius={borderRadius}
      padding={padding}
      accentColor={accentColor}
      accentOnSurface={accentOnSurface}
      textPrimary={textPrimary}
      borderColor={borderColor}
      cardBg={cardBg}
    >
      {!!servicioId && (
        <Text style={{ color: textPrimary, padding: 12 }}>
          Venta adicional · {servicioNombre || "Cargando habitación…"}
          {"\n"}
          Los cambios de anfitrionas se aplicarán al privado al registrar la
          venta.
        </Text>
      )}
      {hasCommissionItem && (
        <Pressable
          style={[styles.selectorBtn, selectorBtnStyle, { borderColor }]}
          onPress={onOpenRoomModal}
          accessibilityLabel="Seleccionar habitación"
          accessibilityRole="button"
        >
          <Ionicons name="business" size={20} color={accentOnSurface} />
          <Text
            style={[styles.selectorText, { color: textPrimary, marginLeft: 10 }]}
          >
            {selectedHabitacion?.nombre || "Seleccionar Habitación"}
          </Text>
        </Pressable>
      )}
      {selectedHabitacion && (
        <View style={{ marginTop: spacing / 2 }}>
          <TimeSelector
            value={selectedTime}
            onChange={onTimeChange}
            step={5}
            min={5}
            max={60}
            label="Tiempo (minutos)"
          />
        </View>
      )}
      <Pressable
        style={[
          styles.selectorBtn,
          selectorBtnStyle,
          { borderColor, marginTop: hasCommissionItem ? spacing / 2 : 0 },
        ]}
        onPress={onOpenClientModal}
        accessibilityLabel="Seleccionar cliente"
        accessibilityRole="button"
      >
        <Ionicons name="person" size={20} color={accentOnSurface} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[styles.selectorText, { color: textPrimary }]}>
            {selectedCliente
              ? (
                (selectedCliente.nombre || selectedCliente.name || "") +
                " " +
                (selectedCliente.apellido ||
                  selectedCliente.lastName ||
                  selectedCliente.last_name ||
                  "")
              ).trim() || "Cliente Seleccionado"
              : "Seleccionar Cliente"}
          </Text>
          {selectedCliente && (
            <View>
              <Text
                style={{
                  fontSize: 13,
                  color: accentOnSurface,
                  fontFamily: FontFamily.bold,
                  marginTop: 2,
                }}
              >
                Saldo Prepago: $
                {Number(
                  selectedCliente.saldo ??
                    selectedCliente.saldo_prepago ??
                    0,
                ).toLocaleString()}
              </Text>
              {selectedCliente.metodo_pago && (
                <Text
                  style={{
                    fontSize: 12,
                    color: textSecondary,
                    fontFamily: FontFamily.semibold,
                    marginTop: 1,
                  }}
                >
                  Cargado con:{" "}
                  {String(selectedCliente.metodo_pago).toUpperCase()}
                </Text>
              )}
            </View>
          )}
        </View>
      </Pressable>
    </CollapsibleSection>
  );
}
