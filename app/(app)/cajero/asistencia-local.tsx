import Ionicons from '@expo/vector-icons/Ionicons';
import { contentColumn } from '@/constants/layout';
import { FontFamily } from '@/constants/fonts';
import { BorderRadius } from '@/constants/spacing';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ErrorState } from '@/components/ui/ErrorState';
import { PremiumHeader } from '@/components/ui/PremiumHeader';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { useAccentColor } from '@/hooks/useAccentColor';
import { AsistenciaResumen, AsistenciaStats, attendanceService } from '@/services/attendance';
import { formatCurrency } from '@/utils/format';

export default function AsistenciaLocalScreen() {
  const router = useRouter();
  const { accentColor, bg, cardBg, textPrimary, textSecondary, borderColor, accentOnSurface} =
    useAccentColor();
  const [data, setData] = useState<AsistenciaResumen[]>([]);
  const [stats, setStats] = useState<AsistenciaStats | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    try {
      setError('');
      const [res, statsRes] = await Promise.all([
        attendanceService.resumen(signal),
        attendanceService.estadisticas(signal).catch(() => null),
      ]);
      if (signal?.aborted) return;
      if (!res.success) throw new Error(res.message || 'No se pudo cargar la asistencia');
      setData(Array.isArray(res.data) ? res.data : []);
      setStats(
        statsRes?.success && Array.isArray(statsRes.data) ? statsRes.data[0] ?? null : null,
      );
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setError(err?.message || 'Error de conexión');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const ac = new AbortController();
      fetchData(ac.signal);
      return () => ac.abort();
    }, [fetchData]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase('es');
    return data
      .filter(item =>
        `${item.nombre_completo ?? ''} ${item.nick ?? ''}`
          .toLocaleLowerCase('es')
          .includes(query),
      )
      .sort((a, b) =>
        String(a.nombre_completo ?? a.nick ?? '').localeCompare(
          String(b.nombre_completo ?? b.nick ?? ''),
          'es',
          { sensitivity: 'base' },
        ),
      );
  }, [data, searchTerm]);

  const totalPersonal = stats?.total ?? data.length;

  const renderItem = useCallback(
    ({ item }: { item: AsistenciaResumen }) => {
      const nombre = item.nombre_completo || item.nick || 'Sin nombre';
      const inicial = nombre.trim().charAt(0).toUpperCase();
      return (
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          <View style={[styles.avatar, { backgroundColor: `${accentColor}22` }]}>
            <Text style={[styles.avatarText, { color: accentOnSurface }]}>{inicial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: textPrimary }]} numberOfLines={1}>
              {nombre}
            </Text>
            <Text style={[styles.meta, { color: textSecondary }]} numberOfLines={1}>
              {[item.nick ? `@${item.nick}` : null, item.rol].filter(Boolean).join(' · ') ||
                'Sin nick'}
            </Text>
            <Text style={[styles.attendanceCount, { color: accentOnSurface }]}>
              {Number(item.total_asistencias) || 0} días
            </Text>
            <View style={styles.financials}>
              <Text style={[styles.financialText, { color: textSecondary }]}>Sueldo {formatCurrency(item.sueldo_total)}</Text>
              <Text style={[styles.financialText, { color: textSecondary }]}>Aporte {formatCurrency(item.aporte_total)}</Text>
              <Text style={[styles.financialText, { color: textSecondary }]}>Descuento {formatCurrency(item.descuento_total)}</Text>
              <Text style={[styles.totalText, { color: textPrimary }]}>Total {formatCurrency(item.total_final)}</Text>
            </View>
          </View>
        </View>
      );
    },
    [accentColor, accentOnSurface, borderColor, cardBg, textPrimary, textSecondary],
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <PremiumHeader title="Asistencias" subtitle="Resumen del personal" />
        <View style={{ padding: 16, gap: 12 }}>
          <SkeletonLoader width="100%" height={112} borderRadius={BorderRadius.card} />
          <SkeletonLoader width="100%" height={76} borderRadius={BorderRadius.card} />
          <SkeletonLoader width="100%" height={76} borderRadius={BorderRadius.card} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <PremiumHeader
        title="Asistencias"
        subtitle={`${totalPersonal} ${totalPersonal === 1 ? 'persona' : 'personas'} · ${stats?.presentes ?? 0} presentes`}
        onBack={() => router.back()}
      />

      {error ? (
        <ErrorState
          title="No se pudo cargar la asistencia"
          message={error}
          onRetry={() => {
            setLoading(true);
            fetchData();
          }}
        />
      ) : (
        <View style={styles.content}>
          {stats && (
            <View style={styles.statsGrid}>
              {[
                {
                  label: 'Presentes',
                  value: stats.presentes,
                  detail: `${stats.porcentajeAsistencia}% tasa de asistencia`,
                },
                {
                  label: 'Ausentes',
                  value: stats.ausentes,
                  detail: `${100 - stats.porcentajeAsistencia}% tasa de inasistencia`,
                },
                { label: 'Total personal', value: stats.total, detail: 'Usuarios' },
              ].map(metric => (
                <View key={metric.label} style={[styles.metricCard, { backgroundColor: cardBg, borderColor }]}>
                  <Text style={[styles.metricLabel, { color: textSecondary }]}>{metric.label}</Text>
                  <Text style={[styles.metricValue, { color: textPrimary }]}>{metric.value}</Text>
                  <Text style={[styles.metricDetail, { color: textSecondary }]}>{metric.detail}</Text>
                </View>
              ))}
            </View>
          )}
          <TextInput
            accessibilityLabel="Buscar por nombre o nick"
            placeholder="Buscar por nombre o nick"
            placeholderTextColor={textSecondary}
            value={searchTerm}
            onChangeText={setSearchTerm}
            style={[styles.searchInput, { backgroundColor: cardBg, borderColor, color: textPrimary }]}
          />
          <FlatList
            data={filteredData}
            keyExtractor={item => String(item.id_usuario)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accentColor} />
            }
            ListEmptyComponent={
              <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
                <Ionicons name="people-outline" size={48} color={textSecondary} />
                <Text style={[styles.emptyText, { color: textSecondary }]}>
                  {searchTerm ? 'No se encontraron asistencias' : 'No hay asistencias para mostrar'}
                </Text>
              </View>
            }
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingTop: 16, gap: 12 },
  list: { ...contentColumn, paddingHorizontal: 16, paddingBottom: 40, gap: 10, flexGrow: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    padding: 14,
  },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 17, fontFamily: FontFamily.black },
  name: { fontSize: 14, fontFamily: FontFamily.extrabold },
  meta: { fontSize: 12, marginTop: 2 },
  attendanceCount: { fontSize: 12, fontFamily: FontFamily.extrabold, marginTop: 8 },
  financials: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  financialText: { fontSize: 11 },
  totalText: { fontSize: 11, fontFamily: FontFamily.extrabold },
  statsGrid: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  metricCard: { flex: 1, borderRadius: BorderRadius.card, borderWidth: 1, padding: 12 },
  metricLabel: { fontSize: 11 },
  metricValue: { fontSize: 19, fontFamily: FontFamily.extrabold, marginTop: 4 },
  metricDetail: { fontSize: 9, marginTop: 4 },
  searchInput: { height: 44, marginHorizontal: 16, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1 },
  emptyCard: { borderRadius: BorderRadius.card, padding: 40, alignItems: 'center', margin: 16 },
  emptyText: { fontSize: 14, marginTop: 12, textAlign: 'center' },
});
