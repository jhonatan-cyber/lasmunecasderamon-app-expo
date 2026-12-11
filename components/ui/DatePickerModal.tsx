import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppModal as Modal } from '@/components/ui/AppModal';
import { useAccentColor } from '@/hooks/useAccentColor';
import { BorderRadius, FontSize } from '@/constants/spacing';
import { FontFamily } from '@/constants/fonts';
import { hoyISO } from '@/utils/date';

const DIAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

const aISO = (anio: number, mes: number, dia: number) =>
  `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

const parseISO = (valor?: string | null): Date | null => {
  if (!valor || !ISO.test(valor)) return null;
  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
};

export interface DatePickerModalProps {
  visible: boolean;

  value?: string | null;
  title?: string;

  min?: string;
  max?: string;
  onSelect: (valor: string) => void;
  onClose: () => void;
}

export const DatePickerModal = ({
  visible,
  value,
  title,
  min,
  max,
  onSelect,
  onClose,
}: DatePickerModalProps) => {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar calendario"
        />

{visible ? (
          <CalendarBody
            value={value}
            title={title}
            min={min}
            max={max}
            onSelect={onSelect}
            onClose={onClose}
            bottomInset={insets.bottom}
          />
        ) : null}
      </View>
    </Modal>
  );
};

interface CalendarBodyProps {
  value?: string | null;
  title?: string;
  min?: string;
  max?: string;
  bottomInset: number;
  onSelect: (valor: string) => void;
  onClose: () => void;
}

const CalendarBody = ({
  value,
  title,
  min,
  max,
  bottomInset,
  onSelect,
  onClose,
}: CalendarBodyProps) => {
  const {
    accentColor,
    accentText,
    cardBg,
    surfaceMuted,
    borderColor,
    textPrimary,
    textSecondary,
  } = useAccentColor();

  const hoy = hoyISO();
  const [mes, setMes] = useState(() => parseISO(value) ?? new Date());

  const habilitado = (dia: string) => (!min || dia >= min) && (!max || dia <= max);

const mesAlcanzable = (delta: number) => {
    const primero = new Date(mes.getFullYear(), mes.getMonth() + delta, 1);
    const ultimo = new Date(mes.getFullYear(), mes.getMonth() + delta + 1, 0);
    const desde = aISO(primero.getFullYear(), primero.getMonth(), 1);
    const hasta = aISO(ultimo.getFullYear(), ultimo.getMonth(), ultimo.getDate());
    return (!max || desde <= max) && (!min || hasta >= min);
  };

  const irA = (delta: number) => {
    if (!mesAlcanzable(delta)) return;
    setMes(new Date(mes.getFullYear(), mes.getMonth() + delta, 1));
  };

  const celdas = useMemo(() => {
    const primero = new Date(mes.getFullYear(), mes.getMonth(), 1);
    const inicio = new Date(mes.getFullYear(), mes.getMonth(), 1 - primero.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const fecha = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
      return {
        valor: aISO(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()),
        dia: fecha.getDate(),
        delMes: fecha.getMonth() === mes.getMonth() && fecha.getFullYear() === mes.getFullYear(),
      };
    });
  }, [mes]);

  const etiquetaMes = `${MESES[mes.getMonth()]} ${mes.getFullYear()}`;

  const navBtn = (
    icon: 'play-back' | 'chevron-back' | 'chevron-forward' | 'play-forward',
    delta: number,
    label: string,
  ) => {
    const activo = mesAlcanzable(delta);
    return (
      <Pressable
        onPress={() => irA(delta)}
        disabled={!activo}
        style={[
          styles.navBtn,
          { backgroundColor: surfaceMuted, opacity: activo ? 1 : 0.4 },
        ]}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !activo }}
      >
        <Ionicons name={icon} size={16} color={textPrimary} />
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.content,
        { backgroundColor: cardBg, paddingBottom: 20 + bottomInset },
      ]}
      accessibilityViewIsModal
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: textPrimary }]} numberOfLines={1}>
          {title ?? 'Selecciona una fecha'}
        </Text>
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Cerrar calendario"
        >
          <Ionicons name="close" size={24} color={textPrimary} />
        </Pressable>
      </View>

      <View style={styles.monthRow}>
        {navBtn('play-back', -12, 'Año anterior')}
        {navBtn('chevron-back', -1, 'Mes anterior')}
        <Text style={[styles.monthLabel, { color: textPrimary }]} numberOfLines={1}>
          {etiquetaMes}
        </Text>
        {navBtn('chevron-forward', 1, 'Mes siguiente')}
        {navBtn('play-forward', 12, 'Año siguiente')}
      </View>

      <View style={styles.weekDays}>
        {DIAS.map((dia, i) => (
          <Text key={`${dia}-${i}`} style={[styles.weekDayText, { color: textSecondary }]}>
            {dia}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {celdas.map(celda => {
          const activo = habilitado(celda.valor);
          const seleccionado = value === celda.valor;
          const esHoy = celda.valor === hoy;
          return (
            <Pressable
              key={celda.valor}
              onPress={() => onSelect(celda.valor)}
              disabled={!activo}
              style={styles.dayCell}
              accessibilityRole="button"
              accessibilityLabel={`${celda.dia} de ${MESES[mes.getMonth()]}`}
              accessibilityState={{ selected: seleccionado, disabled: !activo }}
            >
              <View
                style={[
                  styles.dayInner,
                  seleccionado && { backgroundColor: accentColor },
                  esHoy && !seleccionado && { borderWidth: 1.5, borderColor: accentColor },
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    { color: seleccionado ? accentText : textPrimary },
                    !celda.delMes && styles.dayMuted,
                    !activo && styles.dayDisabled,
                  ]}
                >
                  {celda.dia}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={onClose}
          style={[styles.btn, styles.btnGhost, { borderColor }]}
          accessibilityRole="button"
          accessibilityLabel="Cancelar"
        >
          <Text style={[styles.btnText, { color: textPrimary }]}>Cancelar</Text>
        </Pressable>
        <Pressable
          onPress={() => onSelect(hoy)}
          disabled={!habilitado(hoy)}
          style={[
            styles.btn,
            { backgroundColor: accentColor, opacity: habilitado(hoy) ? 1 : 0.5 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Elegir hoy"
        >
          <Text style={[styles.btnText, { color: accentText }]}>Hoy</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    borderTopLeftRadius: BorderRadius.card,
    borderTopRightRadius: BorderRadius.card,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  title: { flexShrink: 1, fontSize: 18, fontFamily: FontFamily.black },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontFamily: FontFamily.extrabold,
    textTransform: 'capitalize',
  },
  weekDays: { flexDirection: 'row', marginBottom: 4 },
  weekDayText: {
    flex: 1,
    fontSize: 11,
    fontFamily: FontFamily.extrabold,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: `${100 / 7}%`,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayInner: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 14, fontFamily: FontFamily.semibold },
  dayMuted: { opacity: 0.45 },
  dayDisabled: { opacity: 0.25 },
  footer: { flexDirection: 'row', gap: 10, marginTop: 16 },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGhost: { borderWidth: 1 },
  btnText: { fontSize: FontSize.sm, fontFamily: FontFamily.black, letterSpacing: 0.5 },
});
