import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { StyleProp, ViewStyle } from "react-native";

import { CollapsibleSection } from "@/features/ventas/components/nueva-venta/CollapsibleSection";
import { PaymentMethodSelect } from "@/components/cajero/forms/PaymentMethodSelect";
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
  borderColor: string;
  cardBg: string;
  selectorBtnStyle: StyleProp<ViewStyle>;
  metodoPago: any;
  selectedCliente: any;
  selectedSegundoCliente: any;
  secondaryClientes: any[];
  onSelectMetodo: (valor: any) => void;
  onPressSecondaryClient: () => void;
}

export function MetodoPagoSection({
  collapsed,
  onToggle,
  fontSize,
  borderRadius,
  padding,
  spacing,
  accentColor,
  accentOnSurface,
  textPrimary,
  borderColor,
  cardBg,
  selectorBtnStyle,
  metodoPago,
  selectedCliente,
  selectedSegundoCliente,
  secondaryClientes,
  onSelectMetodo,
  onPressSecondaryClient,
}: Props) {
  return (
    <CollapsibleSection
      title="4. Método de Pago"
      collapsed={collapsed}
      onToggle={onToggle}
      fontSize={fontSize}
      fontFamily={FontFamily.black}
      borderRadius={borderRadius}
      padding={padding}
      accentColor={accentColor}
      accentOnSurface={accentOnSurface}
      textPrimary={textPrimary}
      borderColor={borderColor}
      cardBg={cardBg}
      contentStyle={{ paddingBottom: spacing }}
    >
      <PaymentMethodSelect
        showLabel={false}
        selectedMethod={metodoPago}
        onSelect={onSelectMetodo}
        showPrepago={
          !!selectedCliente &&
          Number(selectedCliente.saldo ?? selectedCliente.saldo_prepago ?? 0) >
            0
        }
        disabledMethods={
          selectedCliente &&
          Number(selectedCliente.saldo ?? selectedCliente.saldo_prepago ?? 0) <=
            0
            ? ["prepago"]
            : []
        }
      />

      {metodoPago === "prepago" && secondaryClientes.length > 0 && (
        <View style={{ marginTop: spacing / 2 }}>
          <Pressable
            style={[
              styles.selectorBtn,
              selectorBtnStyle,
              { borderColor: selectedSegundoCliente ? accentColor : borderColor },
            ]}
            onPress={onPressSecondaryClient}
            accessibilityRole="button"
            accessibilityLabel={
              selectedSegundoCliente
                ? "Repartir prepago con otro cliente"
                : "Seleccionar segundo cliente para prepago"
            }
          >
            <Ionicons
              name={selectedSegundoCliente ? "people" : "person-add"}
              size={20}
              color={accentOnSurface}
            />
            <Text
              style={[styles.selectorText, { color: textPrimary, marginLeft: 10 }]}
            >
              {selectedSegundoCliente
                ? `${selectedSegundoCliente.nombre || selectedSegundoCliente.name || ""} ${selectedSegundoCliente.apellido || selectedSegundoCliente.lastName || ""}`.trim()
                : "Repartir prepago con otro cliente"}
            </Text>
          </Pressable>
        </View>
      )}
    </CollapsibleSection>
  );
}
