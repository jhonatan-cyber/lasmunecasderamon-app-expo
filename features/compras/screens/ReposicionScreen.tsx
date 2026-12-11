import Ionicons from '@expo/vector-icons/Ionicons';
import { contentColumn } from '@/constants/layout';
import { BorderRadius } from '@/constants/spacing';
import { FontFamily } from '@/constants/fonts';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { PremiumHeader } from '@/components/ui/PremiumHeader';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { useAccentColor } from '@/hooks/useAccentColor';
import { comprasService, type OrdenReposicion } from '@/services/compras';
import { formatCurrency } from '@/utils/format';
import { showToast } from '@/utils/toast-lazy';

const subtotalReposicion = (row: OrdenReposicion) => row.cantidad * row.precio_compra;

const totalReposicion = (rows: OrdenReposicion[]) =>
  rows.reduce((total, row) => total + subtotalReposicion(row), 0);

const textoOrdenReposicion = (rows: OrdenReposicion[]): string =>
  [
    'ORDEN DE COMPRA · REPOSICIÓN',
    'Stock total = Bar + Bodega.',
    ...rows.map(
      row =>
        `${row.producto} · ${row.presentacion}\nComprar: ${row.cantidad} unidades.\nPrecio unitario de referencia: ${formatCurrency(row.precio_compra)}\nSubtotal estimado: ${formatCurrency(subtotalReposicion(row))}\nStock actual: ${row.stock_actual}; mínimo: ${row.stock_minimo}; máximo: ${row.stock_maximo}.`,
    ),
    `TOTAL ESTIMADO: ${formatCurrency(totalReposicion(rows))}`,
    'Cantidades calculadas para llegar al máximo, sin superarlo. Orden pendiente de compra; no registra un ingreso de mercadería.',
  ].join('\n\n');

export default function ReposicionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    accentColor,
    accentOnSurface,
    bg,
    cardBg,
    surfaceMuted,
    textPrimary,
    textSecondary,
    borderColor,
    semanticColors,
  } = useAccentColor();

  const [rows, setRows] = useState<OrdenReposicion[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    try {
      setError('');
      const res = await comprasService.replenishment(signal);
      if (signal?.aborted) return;
      if (!res.success) throw new Error(res.message || 'No se pudo cargar la orden');
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Error de conexión');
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

  const unidades = useMemo(
    () => rows.reduce((suma, row) => suma + Number(row.cantidad || 0), 0),
    [rows],
  );
  const total = useMemo(() => totalReposicion(rows), [rows]);

  const compartirWhatsApp = useCallback(async () => {
    if (rows.length === 0) {
      showToast({ type: 'info', text1: 'El stock ya no requiere reposición' });
      return;
    }
    const url = `https://wa.me/?text=${encodeURIComponent(textoOrdenReposicion(rows))}`;
    try {
      await Linking.openURL(url);
    } catch {
      showToast({ type: 'error', text1: 'No se pudo abrir WhatsApp' });
    }
  }, [rows]);

  const registrarCompra = useCallback(() => {
    if (rows.length === 0) {
      showToast({ type: 'info', text1: 'El stock ya no requiere reposición' });
      return;
    }
    const preset = rows.map(row => ({
      presentacion_id: row.presentacion_id,
      cantidad: row.cantidad,
    }));
    router.push(`/cajero/nueva-compra?preset=${encodeURIComponent(JSON.stringify(preset))}`);
  }, [rows, router]);

  const renderItem = useCallback(
    ({ item }: { item: OrdenReposicion }) => (
      <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.producto, { color: textPrimary }]} numberOfLines={2}>
              {item.producto}
            </Text>
            <Text style={[styles.presentacion, { color: textSecondary }]} numberOfLines={1}>
              {item.presentacion}
            </Text>
          </View>
          <View style={[styles.comprarChip, { backgroundColor: `${accentColor}18` }]}>
            <Text style={[styles.comprarChipText, { color: accentOnSurface }]}>
              Comprar {Number(item.cantidad)}
            </Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <Stat label="Bodega" value={item.stock_bodega} textPrimary={textPrimary} textSecondary={textSecondary} borderColor={borderColor} />
          <Stat label="Bar" value={item.stock_bar} textPrimary={textPrimary} textSecondary={textSecondary} borderColor={borderColor} />
          <Stat label="Stock" value={item.stock_actual} textPrimary={textPrimary} textSecondary={textSecondary} borderColor={borderColor} />
          <Stat label="Mínimo" value={item.stock_minimo} textPrimary={textPrimary} textSecondary={textSecondary} borderColor={borderColor} />
          <Stat label="Máximo" value={item.stock_maximo} textPrimary={textPrimary} textSecondary={textSecondary} borderColor={borderColor} />
          <Stat label="Vencidas" value={item.unidades_vencidas} textPrimary={textPrimary} textSecondary={textSecondary} borderColor={borderColor} />
        </View>

        <View style={[styles.cardFooter, { borderTopColor: borderColor }]}>
          <View>
            <Text style={[styles.footerLabel, { color: textSecondary }]}>Precio unitario</Text>
            <Text style={[styles.footerValue, { color: textPrimary }]}>
              {formatCurrency(item.precio_compra)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.footerLabel, { color: textSecondary }]}>Subtotal</Text>
            <Text style={[styles.footerValue, { color: accentOnSurface }]}>
              {formatCurrency(subtotalReposicion(item))}
            </Text>
          </View>
        </View>
      </View>
    ),
    [accentColor, accentOnSurface, borderColor, cardBg, textPrimary, textSecondary],
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <PremiumHeader title="Orden de compra" subtitle="Comprobando Bar y Bodega…" onBack={() => router.back()} />
        <View style={styles.skeletonWrap}>
          <SkeletonLoader width="100%" height={86} borderRadius={16} />
          <SkeletonLoader width="100%" height={150} borderRadius={20} />
          <SkeletonLoader width="100%" height={150} borderRadius={20} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <PremiumHeader
        title="Orden de compra"
        subtitle="Reposición de productos con stock bajo"
        onBack={() => router.back()}
      />

      <FlatList
        data={rows}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (rows.length ? 120 : 40) }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accentColor} />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            {error ? (
              <ErrorState
                variant="inline"
                title="No se pudo cargar la orden"
                message={error}
                onRetry={() => {
                  setLoading(true);
                  fetchData();
                }}
              />
            ) : null}
            {rows.length > 0 ? (
              <>
                <View style={styles.metricsRow}>
                  <Metric
                    icon="clipboard-outline"
                    label="Presentaciones"
                    value={String(rows.length)}
                    color={semanticColors.warning}
                    surface={semanticColors.warningSurface}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                    borderColor={borderColor}
                  />
                  <Metric
                    icon="cube-outline"
                    label="Unidades"
                    value={String(unidades)}
                    color={accentColor}
                    surface={surfaceMuted}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                    borderColor={borderColor}
                  />
                  <Metric
                    icon="wallet-outline"
                    label="Importe"
                    value={formatCurrency(total)}
                    color={semanticColors.success}
                    surface={semanticColors.successSurface}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                    borderColor={borderColor}
                  />
                </View>
                <Pressable
                  onPress={compartirWhatsApp}
                  style={[styles.shareBtn, { borderColor, backgroundColor: cardBg }]}
                  accessibilityRole="button"
                  accessibilityLabel="Compartir orden por WhatsApp"
                >
                  <Ionicons name="logo-whatsapp" size={18} color={semanticColors.success} />
                  <Text style={[styles.shareText, { color: textPrimary }]}>
                    Compartir por WhatsApp
                  </Text>
                </Pressable>
              </>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          error ? undefined : (
            <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
              <Ionicons name="checkmark-circle-outline" size={48} color={semanticColors.success} />
              <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                No hay productos que necesiten reposición
              </Text>
              <Text style={[styles.emptyText, { color: textSecondary }]}>
                Los productos con límites configurados están dentro del stock mínimo requerido.
              </Text>
            </View>
          )
        }
      />

      {rows.length > 0 ? (
        <View
          style={[
            styles.footer,
            { backgroundColor: cardBg, borderColor, paddingBottom: insets.bottom + 12 },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.footerLabel, { color: textSecondary }]}>Total estimado</Text>
            <Text style={[styles.footerTotal, { color: textPrimary }]}>{formatCurrency(total)}</Text>
          </View>
          <LoadingButton label="Registrar compra" onPress={registrarCompra} style={styles.footerBtn} />
        </View>
      ) : null}
    </View>
  );
}

function Metric({
  icon,
  label,
  value,
  color,
  surface,
  textPrimary,
  textSecondary,
  borderColor,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  borderColor: string;
}) {
  return (
    <View style={[styles.metric, { backgroundColor: surface, borderColor }]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text
        style={[styles.metricValue, { color: textPrimary }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text style={[styles.metricLabel, { color: textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function Stat({
  label,
  value,
  textPrimary,
  textSecondary,
  borderColor,
}: {
  label: string;
  value: number;
  textPrimary: string;
  textSecondary: string;
  borderColor: string;
}) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statLabel, { color: textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.statValue, { color: textPrimary }]}>{Number(value || 0)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  skeletonWrap: { padding: 16, gap: 12 },
  list: { ...contentColumn, padding: 16, gap: 10 },
  header: { gap: 12 },
  metricsRow: { flexDirection: 'row', gap: 8 },
  metric: {
    flex: 1,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    padding: 12,
    gap: 6,
    minWidth: 0,
  },
  metricValue: { fontSize: 17, fontFamily: FontFamily.black },
  metricLabel: { fontSize: 11, fontFamily: FontFamily.extrabold, textTransform: 'uppercase' },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  shareText: { fontSize: 14, fontFamily: FontFamily.bold },
  card: { borderRadius: BorderRadius.card, borderWidth: 1, padding: 14 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  producto: { fontSize: 14, fontFamily: FontFamily.bold },
  presentacion: { fontSize: 12, fontFamily: FontFamily.medium, marginTop: 2 },
  comprarChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9999 },
  comprarChipText: { fontSize: 12, fontFamily: FontFamily.extrabold },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, gap: 8 },
  stat: { minWidth: 72, flexGrow: 1, flexBasis: 72 },
  statLabel: { fontSize: 10, fontFamily: FontFamily.extrabold, textTransform: 'uppercase' },
  statValue: { fontSize: 15, fontFamily: FontFamily.black, marginTop: 2 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
  },
  footerLabel: { fontSize: 11, fontFamily: FontFamily.extrabold, textTransform: 'uppercase' },
  footerValue: { fontSize: 15, fontFamily: FontFamily.extrabold, marginTop: 2 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  footerTotal: { fontSize: 18, fontFamily: FontFamily.black, marginTop: 2 },
  footerBtn: { minWidth: 160 },
  emptyCard: { borderRadius: BorderRadius.card, padding: 40, alignItems: 'center', marginTop: 24 },
  emptyTitle: { fontSize: 15, fontFamily: FontFamily.bold, marginTop: 12, textAlign: 'center' },
  emptyText: { fontSize: 13, fontFamily: FontFamily.medium, marginTop: 6, textAlign: 'center' },
});
