import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BASE_URL } from '@/api/base-url';
import { AppModal as Modal } from '@/components/ui/AppModal';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { useAccentColor } from '@/hooks/useAccentColor';
import { FontSize, BorderRadius } from '@/constants/spacing';
import { FontFamily } from '@/constants/fonts';

export interface AsistenciaMarcaDia {
  id_asistencia?: number | string;
  id_usuario?: number | string;
  nick?: string;
  nombre_completo?: string;
  rol?: string;
  usuario_foto?: string | null;
  estado?: number | string | null;
  fecha_pago?: string | null;
  hora?: string;
}

type AsistenciaDetailModalProps = {
  visible: boolean;
  onClose: () => void;

  selectedDate: string;

  asistencias: AsistenciaMarcaDia[];

  loading?: boolean;
};

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function formatDate(dateStr: string): string {
  if (!dateStr) return 'Sin fecha';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts.map(Number);
  if (!year || !month || month < 1 || month > 12) return dateStr;
  return `${day} de ${MESES[month - 1]} de ${year}`;
}

const horaCorta = (hora?: string) => String(hora ?? '').slice(0, 5);

export function AsistenciaDetailModal({
  visible,
  onClose,
  selectedDate,
  asistencias,
  loading = false,
}: AsistenciaDetailModalProps) {
  const {
    accentColor,
    accentText,
    accentOnSurface,
    cardBg,
    surfaceMuted,
    textPrimary,
    textSecondary,
    borderColor,
    semanticColors,
  } = useAccentColor();

  const total = asistencias.length;
  const detalle = loading ? '' : ` · ${total} ${total === 1 ? 'marca' : 'marcas'}`;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: cardBg, borderColor, borderRadius: BorderRadius.card },
          ]}
        >

          <View style={styles.header}>
            <View style={styles.handle} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: textPrimary }]}>
                Asistencias del día
              </Text>
              <Text style={[styles.subtitle, { color: textSecondary }]} numberOfLines={1}>
                {`${formatDate(selectedDate)}${detalle}`}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: surfaceMuted }]}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
            >
              <Ionicons name="close" size={20} color={textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {loading ? (
              <View style={styles.skeletonList}>
                <SkeletonLoader width="100%" height={64} borderRadius={BorderRadius.card} />
                <SkeletonLoader width="100%" height={64} borderRadius={BorderRadius.card} />
                <SkeletonLoader width="100%" height={64} borderRadius={BorderRadius.card} />
              </View>
            ) : asistencias.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="calendar-outline" size={48} color={textSecondary} />
                <Text style={[styles.emptyText, { color: textSecondary }]}>
                  No hay asistencias este día
                </Text>
              </View>
            ) : (
              asistencias.map((a, idx) => {
                const nombre = a.nombre_completo || a.nick || 'Sin nombre';
                const inicial = nombre.trim().charAt(0).toUpperCase();
                const foto = a.usuario_foto ? `${BASE_URL}/img/users/${a.usuario_foto}` : null;
                const pagado = Number(a.estado) === 0;
                return (
                  <View
                    key={String(a.id_asistencia ?? a.id_usuario ?? idx)}
                    style={[styles.card, { borderColor }]}
                  >
                    {foto ? (
                      <Image source={{ uri: foto }} style={styles.avatar} />
                    ) : (
                      <View style={[styles.avatar, { backgroundColor: `${accentColor}22` }]}>
                        <Text style={[styles.avatarText, { color: accentOnSurface }]}>
                          {inicial}
                        </Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.name, { color: textPrimary }]} numberOfLines={1}>
                        {nombre}
                      </Text>
                      <Text style={[styles.meta, { color: textSecondary }]} numberOfLines={1}>
                        {[a.nick ? `@${a.nick}` : null, a.rol].filter(Boolean).join(' · ') ||
                          'Sin rol'}
                      </Text>
                      <View
                        style={[
                          styles.estadoBadge,
                          {
                            backgroundColor: pagado
                              ? semanticColors.successSurface
                              : semanticColors.warningSurface,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.estadoBadgeText,
                            { color: pagado ? semanticColors.success : semanticColors.warning },
                          ]}
                        >
                          {pagado ? 'Pagado' : 'Por pagar'}
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.timePill, { backgroundColor: surfaceMuted }]}>
                      <Ionicons name="time-outline" size={13} color={textSecondary} />
                      <Text style={[styles.timeText, { color: textPrimary }]}>
                        {horaCorta(a.hora)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

<Pressable
            style={[styles.closeAction, { backgroundColor: accentColor }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cerrar detalle"
          >
            <Text style={[styles.closeActionText, { color: accentText }]}>Cerrar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.2)',
    marginBottom: 12,
  },
  title: {
    fontSize: FontSize.lg,
    fontFamily: FontFamily.extrabold,
  },
  subtitle: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: {
    paddingHorizontal: 20,
    maxHeight: 400,
  },
  skeletonList: {
    gap: 12,
    paddingBottom: 8,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: FontSize.sm,
    marginTop: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 17, fontFamily: FontFamily.black },
  name: { fontSize: 14, fontFamily: FontFamily.extrabold },
  meta: { fontSize: 12, marginTop: 2 },
  estadoBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  estadoBadgeText: { fontSize: 11, fontFamily: FontFamily.bold },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  timeText: { fontSize: 12, fontFamily: FontFamily.extrabold },
  closeAction: {
    margin: 16,
    paddingVertical: 14,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
  },
  closeActionText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.bold,
  },
});
