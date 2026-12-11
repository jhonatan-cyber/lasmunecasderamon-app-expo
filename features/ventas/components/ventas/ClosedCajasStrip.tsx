import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { FontFamily } from '@/constants/fonts';
import { BorderRadius, FontSize, MIN_TOUCH_TARGET } from '@/constants/spacing';
import { useAccentColor } from '@/hooks/useAccentColor';
import type { ClosedCajaItem } from '@/types/ventas';
import { haptic } from '@/utils/haptics';
import { parseDateSafe } from '@/utils/timeUtils';

const PILL_HEIGHT = 32;
const PILL_HIT_SLOP = Math.ceil((MIN_TOUCH_TARGET - PILL_HEIGHT) / 2);

interface ClosedCajasStripProps {
  closedCajas: ClosedCajaItem[];
  selectedCajaId: string | null;
  onSelectCaja: (cajaId: string | null) => void;
}

function formatClosedCajaLabel(caja: ClosedCajaItem): string {
  const dateSource = caja.fecha_cierre || caja.fecha_apertura;
  const date = dateSource ? parseDateSafe(dateSource) : null;
  const dateLabel =
    date && !Number.isNaN(date.getTime())
      ? date.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' })
      : 'Cerrada';
  const cashier = caja.cajero_nombre?.trim().split(/\s+/)[0];
  return cashier ? `${dateLabel} · ${cashier}` : dateLabel;
}

export function ClosedCajasStrip({
  closedCajas,
  selectedCajaId,
  onSelectCaja,
}: ClosedCajasStripProps) {
  const { accentColor, accentText, cardBg, textSecondary, borderColor } =
    useAccentColor();

  if (closedCajas.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      <Pressable
        onPress={() => {
          haptic.select();
          onSelectCaja(null);
        }}
        accessibilityRole="button"
        accessibilityState={{ selected: selectedCajaId === null }}
        hitSlop={{ top: PILL_HIT_SLOP, bottom: PILL_HIT_SLOP }}
        style={[
          styles.chip,
          {
            backgroundColor: selectedCajaId === null ? accentColor : cardBg,
            borderColor: selectedCajaId === null ? accentColor : borderColor,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.chipText,
            { color: selectedCajaId === null ? accentText : textSecondary },
          ]}
        >
          Todas las cajas
        </Text>
      </Pressable>

      {closedCajas.map((caja) => {
        const isActive = selectedCajaId === caja.id_caja;
        return (
          <Pressable
            key={caja.id_caja}
            onPress={() => {
              haptic.select();
              onSelectCaja(caja.id_caja);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            hitSlop={{ top: PILL_HIT_SLOP, bottom: PILL_HIT_SLOP }}
            style={[
              styles.chip,
              {
                backgroundColor: isActive ? accentColor : cardBg,
                borderColor: isActive ? accentColor : borderColor,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.chipText,
                { color: isActive ? accentText : textSecondary },
              ]}
            >
              {formatClosedCajaLabel(caja)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    marginTop: 6,
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    minHeight: PILL_HEIGHT,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.semibold,
  },
});
