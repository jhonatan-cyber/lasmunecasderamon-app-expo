import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { BASE_URL } from '@/api/base-url';
import { contentColumn, tabBarBottomPadding } from '@/constants/layout';
import { FontFamily } from '@/constants/fonts';
import { BorderRadius } from '@/constants/spacing';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AsistenciaDetailModal } from '@/features/asistencia/components/AsistenciaDetailModal';
import { ErrorState } from '@/components/ui/ErrorState';
import { PremiumCalendar } from '@/components/ui/PremiumCalendar';
import { PremiumHeader } from '@/components/ui/PremiumHeader';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { Tabs } from '@/components/ui/Tabs';
import { useAccentColor } from '@/hooks/useAccentColor';
import { attendanceService } from '@/services/attendance';
import { showToast } from '@/utils/toast-lazy';

interface AsistenciaHoy {
  id_asistencia?: number | string;
  fecha?: string;
  hora?: string;
  id_usuario: number | string;
  nick?: string;
  nombre_completo?: string;
  rol?: string;
  usuario_foto?: string | null;
  estado?: number | string | null;
  fecha_pago?: string | null;
  total_asistencias?: number | string;
}

type VistaAsistencia = 'hoy' | 'historial';

const horaCorta = (hora?: string) => String(hora ?? '').slice(0, 5);

const formatearFecha = (fecha: string) => {
  const [year, month, day] = fecha.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export default function AsistenciaLocalScreen({ hideBack }: { hideBack?: boolean }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { accentColor, bg, cardBg, surfaceMuted, textPrimary, textSecondary, borderColor, accentOnSurface, semanticColors} =
    useAccentColor();
  const [data, setData] = useState<AsistenciaHoy[]>([]);
  const [vista, setVista] = useState<VistaAsistencia>('hoy');
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string | null>(null);
  const [fechasActividad, setFechasActividad] = useState<string[]>([]);
  const [mesCalendario, setMesCalendario] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    try {
      setError('');
      const res =
        vista === 'hoy'
          ? await attendanceService.hoy(signal)
          : fechaSeleccionada
            ? await attendanceService.porFecha(fechaSeleccionada, signal)
            : await attendanceService.historial(signal);
      if (signal?.aborted) return;
      if (!res.success) throw new Error(res.message || 'No se pudo cargar la asistencia');
      setData(Array.isArray(res.data) ? (res.data as AsistenciaHoy[]) : []);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setError(err?.message || 'Error de conexión');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [fechaSeleccionada, vista]);

  useFocusEffect(
    useCallback(() => {
      const ac = new AbortController();
      fetchData(ac.signal);
      return () => ac.abort();
    }, [fetchData]),
  );

useEffect(() => {
    if (vista !== 'historial') return;
    const ac = new AbortController();
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const year = mesCalendario.getFullYear();
    const month = mesCalendario.getMonth();
    const startDate = fmt(new Date(year, month, -6));
    const endDate = fmt(new Date(year, month + 1, 7));

    attendanceService
      .fechasConActividad(startDate, endDate, ac.signal)
      .then(res => {
        if (ac.signal.aborted) return;
        setFechasActividad(res?.success && Array.isArray(res.data) ? (res.data as string[]) : []);
      })
      .catch(() => {
        if (!ac.signal.aborted) setFechasActividad([]);
      });

    return () => ac.abort();
  }, [mesCalendario, vista]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const personas = useMemo(
    () => new Set(data.map(item => String(item.id_usuario))).size,
    [data],
  );

  const cambiarVista = useCallback((nuevaVista: VistaAsistencia) => {
    if (nuevaVista === vista) return;
    setLoading(true);
    setError('');
    setFechaSeleccionada(null);
    setVista(nuevaVista);
  }, [vista]);

  const cambiarFecha = useCallback((fecha: string) => {
    if (fecha === fechaSeleccionada) return;
    if (!fechasActividad.includes(fecha)) {
      showToast({
        type: 'info',
        text1: 'Sin asistencias registradas',
        text2: 'No hubo actividad en esta fecha',
      });
      return;
    }
    setLoading(true);
    setError('');
    setFechaSeleccionada(fecha);
  }, [fechaSeleccionada, fechasActividad]);

  const tabs = (
    <Tabs
      tabs={[
        { key: 'hoy', label: 'Hoy', icon: 'today-outline' },
        { key: 'historial', label: 'Historial', icon: 'time-outline' },
      ]}
      activeKey={vista}
      onChange={cambiarVista}
      accentColor={accentColor}
      cardBg={cardBg}
      textSecondary={textSecondary}
      borderColor={borderColor}
      variant="pills"
      size="lg"
      wrap
    />
  );

  const eventosCalendario = useMemo(
    () => fechasActividad.map(fecha => ({ date: fecha, type: 'asistencia' })),
    [fechasActividad],
  );

  const fechaEtiqueta = fechaSeleccionada ? formatearFecha(fechaSeleccionada) : '';
  const subtitulo =
    vista === 'hoy'
      ? loading
        ? 'Marcas de hoy'
        : `${data.length} marcas · ${personas} personas`
      : fechaSeleccionada
        ? loading
          ? `Cargando asistencia del ${fechaEtiqueta}`
          : `${data.length} marcas · ${personas} personas · ${fechaEtiqueta}`
        : loading
          ? 'Historial de marcas'
          : `${personas} personas con historial`;

  const renderItem = useCallback(
    ({ item }: { item: AsistenciaHoy }) => {
      const nombre = item.nombre_completo || item.nick || 'Sin nombre';
      const inicial = nombre.trim().charAt(0).toUpperCase();
      const foto = item.usuario_foto ? `${BASE_URL}/img/users/${item.usuario_foto}` : null;
      const pagado = Number(item.estado) === 0;
      return (
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          {foto ? (
            <Image source={{ uri: foto }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: `${accentColor}22` }]}>
              <Text style={[styles.avatarText, { color: accentOnSurface }]}>{inicial}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: textPrimary }]} numberOfLines={1}>
              {nombre}
            </Text>
            <Text style={[styles.meta, { color: textSecondary }]} numberOfLines={1}>
              {[item.nick ? `@${item.nick}` : null, item.rol].filter(Boolean).join(' · ') ||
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
              {horaCorta(item.hora)}
            </Text>
          </View>
        </View>
      );
    },
    [accentColor, accentOnSurface, borderColor, cardBg, surfaceMuted, textPrimary, textSecondary, semanticColors],
  );

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <PremiumHeader
        title="Asistencia en el local"
        subtitle={subtitulo}
        onBack={hideBack ? undefined : () => router.back()}
      />
      {tabs}
      {vista === 'historial' ? (
        <View
          style={[styles.historialWrap, { paddingBottom: hideBack ? tabBarBottomPadding : insets.bottom + 20 }]}
        >
          <PremiumCalendar
            fill
            events={eventosCalendario}
            selectedDates={fechaSeleccionada ? [fechaSeleccionada] : []}
            onDateToggle={cambiarFecha}
            currentMonth={mesCalendario}
            onMonthChange={setMesCalendario}
          />
        </View>
      ) : (
        <FlatList
          data={!loading && !error ? data : []}
          keyExtractor={item => String(item.id_asistencia ?? item.id_usuario)}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, hideBack && { paddingBottom: tabBarBottomPadding }]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accentColor} />
          }
          ListEmptyComponent={
            error ? (
              <ErrorState
                title="No se pudo cargar la asistencia"
                message={error}
                onRetry={() => {
                  setLoading(true);
                  fetchData();
                }}
              />
            ) : loading ? (
              <View style={styles.skeletonList}>
                <SkeletonLoader width="100%" height={76} borderRadius={BorderRadius.card} />
                <SkeletonLoader width="100%" height={76} borderRadius={BorderRadius.card} />
                <SkeletonLoader width="100%" height={76} borderRadius={BorderRadius.card} />
              </View>
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
                <Ionicons name="people-outline" size={48} color={textSecondary} />
                <Text style={[styles.emptyText, { color: textSecondary }]}>
                  Todavía no hay marcas de asistencia hoy
                </Text>
              </View>
            )
          }
        />
      )}

      <AsistenciaDetailModal
        visible={vista === 'historial' && !!fechaSeleccionada}
        onClose={() => setFechaSeleccionada(null)}
        selectedDate={fechaSeleccionada ?? ''}
        asistencias={data}
        loading={loading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { ...contentColumn, padding: 16, paddingBottom: 40, gap: 10 },
  historialWrap: { flex: 1 },
  skeletonList: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    padding: 14,
  },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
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
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    gap: 6,
  },
  backText: { fontFamily: FontFamily.extrabold, fontSize: 13, letterSpacing: 0.5 },
  emptyCard: { borderRadius: BorderRadius.card, padding: 40, alignItems: 'center', margin: 16 },
  emptyText: { fontSize: 14, marginTop: 12, textAlign: 'center' },
});
