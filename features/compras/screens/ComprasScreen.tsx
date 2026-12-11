import Ionicons from '@expo/vector-icons/Ionicons';
import { contentColumn, TAB_BAR_HEIGHT } from '@/constants/layout';
import { BorderRadius } from '@/constants/spacing';
import { FontFamily } from '@/constants/fonts';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppModal as Modal } from '@/components/ui/AppModal';
import { ErrorState } from '@/components/ui/ErrorState';
import { PremiumFAB } from '@/components/ui/PremiumFAB';
import { PremiumHeader } from '@/components/ui/PremiumHeader';
import { SearchBar } from '@/components/ui/SearchBar';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { useAccentColor } from '@/hooks/useAccentColor';
import { comprasService, type Compra } from '@/services/compras';
import { formatCurrency } from '@/utils/format';
import { parseDateSafe } from '@/utils/timeUtils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type SortField = 'date' | 'total' | 'proveedor' | 'folio';

const SORT_OPTIONS: { field: SortField; label: string }[] = [
  { field: 'date', label: 'Fecha' },
  { field: 'total', label: 'Total' },
  { field: 'proveedor', label: 'Proveedor' },
  { field: 'folio', label: 'Folio' },
];

const fechaCorta = (fecha: string) =>
  parseDateSafe(fecha).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function ComprasScreen({ hideBack }: { hideBack?: boolean } = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    accentColor,
    bg,
    cardBg,
    surfaceMuted,
    textPrimary,
    textSecondary,
    borderColor,
    accentOnSurface,
    accentText,
    semanticColors,
  } = useAccentColor();
  const [data, setData] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Compra | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [repCount, setRepCount] = useState<number | null>(null);

const sinReposicion = repCount === 0;

const fabBottom = hideBack
    ? Math.max(insets.bottom, 16) + TAB_BAR_HEIGHT + 16
    : Math.max(insets.bottom, 16) + 16;
  const listBottomPadding = fabBottom + 56 + 16;

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    try {
      setError('');
      const res = await comprasService.list(signal);
      if (signal?.aborted) return;
      if (!res.success) throw new Error(res.message || 'No se pudieron cargar las compras');
      setData(Array.isArray(res.data) ? res.data : []);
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

  const fetchRepCount = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await comprasService.replenishment(signal);
      if (signal?.aborted) return;
      setRepCount(res.success && Array.isArray(res.data) ? res.data.length : null);
    } catch {
      if (!signal?.aborted) setRepCount(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const ac = new AbortController();
      fetchData(ac.signal);
      fetchRepCount(ac.signal);
      return () => ac.abort();
    }, [fetchData, fetchRepCount]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
    fetchRepCount();
  }, [fetchData, fetchRepCount]);

  const totalCompras = useMemo(
    () => data.reduce((suma, compra) => suma + Number(compra.total || 0), 0),
    [data],
  );

  const filtradas = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    const base = term
      ? data.filter(
          compra =>
            compra.folio.toLowerCase().includes(term) ||
            (compra.usuario_nombre || '').toLowerCase().includes(term) ||
            (compra.proveedor || '').toLowerCase().includes(term) ||
            (compra.detalles || []).some(
              detalle =>
                (detalle.producto_nombre || '').toLowerCase().includes(term) ||
                (detalle.presentacion_nombre || '').toLowerCase().includes(term),
            ),
        )
      : data;
    const compareText = (a: string, b: string) =>
      a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' });
    const ascendente = sortDir === 'asc';
    return [...base].sort((a, b) => {
      let order = 0;
      switch (sortField) {
        case 'total':
          order = ascendente
            ? Number(a.total || 0) - Number(b.total || 0)
            : Number(b.total || 0) - Number(a.total || 0);
          break;
        case 'proveedor': {
          const porTexto = compareText(a.proveedor || '', b.proveedor || '');
          order = ascendente ? porTexto : -porTexto;
          break;
        }
        case 'folio': {
          const porTexto = compareText(a.folio, b.folio);
          order = ascendente ? porTexto : -porTexto;
          break;
        }
        default: {
          const porFecha = compareText(String(a.fecha_crea || ''), String(b.fecha_crea || ''));
          order = ascendente ? porFecha : -porFecha;
        }
      }
      return order || compareText(String(a.id), String(b.id));
    });
  }, [data, busqueda, sortField, sortDir]);

  const cambiarOrden = useCallback(
    (field: SortField) => {
      if (field === sortField) {
        setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
        return;
      }
      setSortField(field);
      setSortDir(field === 'date' ? 'desc' : 'asc');
    },
    [sortField],
  );

  const renderItem = useCallback(
    ({ item }: { item: Compra }) => (
      <Pressable
        onPress={() => setSelected(item)}
        style={[styles.card, { backgroundColor: cardBg, borderColor }]}
        accessibilityRole="button"
        accessibilityLabel={`Ver detalle de compra ${item.folio}`}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.folio, { color: textPrimary }]}>{item.folio}</Text>
            <Text style={[styles.meta, { color: textSecondary }]}>
              {fechaCorta(item.fecha_crea)}
              {item.usuario_nombre ? ` · ${item.usuario_nombre}` : ''}
            </Text>
          </View>
          <Text style={[styles.total, { color: accentOnSurface }]}>
            {formatCurrency(item.total)}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.chipRow}>
            <View style={[styles.chip, { backgroundColor: `${accentColor}18` }]}>
              <Ionicons name="cube-outline" size={12} color={accentOnSurface} />
              <Text style={[styles.chipText, { color: accentOnSurface }]}>
                {item.detalles?.length || 0} ítems
              </Text>
            </View>
            {item.metodo_pago ? (
              <View style={[styles.chip, { backgroundColor: surfaceMuted }]}>
                <Text style={[styles.chipText, { color: textSecondary }]}>
                  {item.metodo_pago}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.proveedor, { color: textSecondary }]} numberOfLines={1}>
            {item.proveedor || 'Sin proveedor'}
          </Text>
        </View>
      </Pressable>
    ),
    [accentColor, accentOnSurface, borderColor, cardBg, surfaceMuted, textPrimary, textSecondary],
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <PremiumHeader title="Compras" subtitle="Últimas 100 compras" />
        <View style={{ padding: 16, gap: 12 }}>
          <SkeletonLoader width="100%" height={110} borderRadius={20} />
          <SkeletonLoader width="100%" height={110} borderRadius={20} />
          <SkeletonLoader width="100%" height={110} borderRadius={20} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <PremiumHeader
        title="Compras"
        subtitle={`${data.length} compras · ${formatCurrency(totalCompras)}`}
        onBack={hideBack ? undefined : () => router.back()}
      />

      <View style={styles.controls}>
        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => router.push('/cajero/reposicion')}
            disabled={sinReposicion}
            style={[
              styles.actionBtn,
              { backgroundColor: cardBg, borderColor },
              sinReposicion && styles.actionBtnDisabled,
            ]}
            accessibilityRole="button"
            accessibilityState={{ disabled: sinReposicion }}
            accessibilityLabel="Órdenes de compra por reposición"
          >
            <Ionicons
              name="clipboard-outline"
              size={18}
              color={sinReposicion ? textSecondary : semanticColors.warning}
            />
            <Text style={[styles.actionText, { color: sinReposicion ? textSecondary : textPrimary }]}>
              Reposición
            </Text>
            {repCount !== null && repCount > 0 ? (
              <View style={[styles.badge, { backgroundColor: `${accentColor}22` }]}>
                <Text style={[styles.badgeText, { color: accentOnSurface }]}>{repCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <SearchBar
          compact
          placeholder="Buscar folio, proveedor o producto…"
          value={busqueda}
          onChangeText={setBusqueda}
          onClear={() => setBusqueda('')}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortRow}
        >
          {SORT_OPTIONS.map(opcion => {
            const activo = sortField === opcion.field;
            return (
              <Pressable
                key={opcion.field}
                onPress={() => cambiarOrden(opcion.field)}
                style={[
                  styles.sortChip,
                  {
                    backgroundColor: activo ? accentColor : 'transparent',
                    borderColor: activo ? accentColor : borderColor,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                accessibilityLabel={`Ordenar por ${opcion.label}`}
              >
                <Text style={[styles.sortChipText, { color: activo ? accentText : textSecondary }]}>
                  {opcion.label}
                </Text>
                {activo ? (
                  <Ionicons
                    name={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'}
                    size={12}
                    color={accentText}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {error ? (
        <ErrorState
          title="No se pudieron cargar las compras"
          message={error}
          onRetry={() => {
            setLoading(true);
            fetchData();
          }}
        />
      ) : (
        <FlatList
          data={filtradas}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { paddingBottom: listBottomPadding }]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accentColor} />
          }
          ListEmptyComponent={
            <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
              <Ionicons
                name={busqueda ? 'search-outline' : 'bag-handle-outline'}
                size={48}
                color={textSecondary}
              />
              <Text style={[styles.emptyText, { color: textSecondary }]}>
                {busqueda ? 'No hay compras que coincidan' : 'No hay compras registradas'}
              </Text>
            </View>
          }
        />
      )}

      <PremiumFAB
        icon="add"
        accessibilityLabel="Nueva compra"
        onPress={() => router.push('/cajero/nueva-compra')}
        withTabBar={!!hideBack}
        visible={!selected}
      />

      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: textPrimary }]}>
                  Compra {selected?.folio}
                </Text>
                <Text style={[styles.meta, { color: textSecondary }]}>
                  {selected ? fechaCorta(selected.fecha_crea) : ''}
                </Text>
              </View>
              <Pressable onPress={() => setSelected(null)} hitSlop={10}
                accessibilityRole="button" accessibilityLabel="Cerrar detalle de compra"
              >
                <Ionicons name="close" size={22} color={textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 380 }}>
              {selected?.detalles?.map(detalle => (
                <View
                  key={String(detalle.id)}
                  style={[styles.detalleRow, { borderTopColor: borderColor }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.detalleNombre, { color: textPrimary }]}>
                      {detalle.producto_nombre || 'Producto'}
                      {detalle.presentacion_nombre ? ` · ${detalle.presentacion_nombre}` : ''}
                    </Text>
                    <Text style={[styles.meta, { color: textSecondary }]}>
                      {detalle.cantidad} × {formatCurrency(detalle.precio_compra)}
                      {detalle.fecha_vencimiento
                        ? ` · vence ${parseDateSafe(detalle.fecha_vencimiento).toLocaleDateString('es-CL')}`
                        : ''}
                    </Text>
                  </View>
                  <Text style={[styles.detalleSubtotal, { color: textPrimary }]}>
                    {formatCurrency(detalle.subtotal)}
                  </Text>
                </View>
              ))}

              <View style={[styles.modalInfo, { borderTopColor: borderColor }]}>
                <Text style={[styles.meta, { color: textSecondary }]}>
                  Proveedor: {selected?.proveedor || 'Sin proveedor'}
                  {selected?.telefono ? ` · ${selected.telefono}` : ''}
                </Text>
                <Text style={[styles.meta, { color: textSecondary }]}>
                  Pago: {selected?.metodo_pago || 'Sin método'}
                  {selected?.usuario_nombre ? ` · Registró ${selected.usuario_nombre}` : ''}
                </Text>
                {selected?.observaciones ? (
                  <Text style={[styles.meta, { color: textSecondary }]}>
                    {selected.observaciones}
                  </Text>
                ) : null}
              </View>
            </ScrollView>

            <View style={[styles.modalTotal, { borderTopColor: borderColor }]}>
              <Text style={[styles.modalTotalLabel, { color: textSecondary }]}>TOTAL</Text>
              <Text style={[styles.modalTotalValue, { color: accentOnSurface }]}>
                {formatCurrency(selected?.total || 0)}
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  controls: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    minWidth: 0,
  },
  actionText: { fontSize: 13, fontFamily: FontFamily.bold },
  actionBtnDisabled: { opacity: 0.5 },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 9999,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, fontFamily: FontFamily.extrabold },
  sortRow: { gap: 8, paddingVertical: 2, paddingRight: 8 },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9999,
    borderWidth: 1,
  },
  sortChipText: { fontSize: 12, fontFamily: FontFamily.bold },
  list: { ...contentColumn, padding: 16, paddingBottom: 40, gap: 10 },
  card: { borderRadius: BorderRadius.card, borderWidth: 1, padding: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  folio: { fontSize: 15, fontFamily: FontFamily.black },
  meta: { fontSize: 12, marginTop: 3 },
  total: { fontSize: 17, fontFamily: FontFamily.black },
  cardFooter: { marginTop: 12, gap: 8 },
  chipRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  chipText: { fontSize: 12, fontFamily: FontFamily.bold, textTransform: 'capitalize' },
  proveedor: { fontSize: 12, fontFamily: FontFamily.semibold },
  emptyCard: { borderRadius: BorderRadius.card, padding: 40, alignItems: 'center', margin: 16 },
  emptyText: { fontSize: 14, marginTop: 12, textAlign: 'center' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: BorderRadius.card,
    borderTopRightRadius: BorderRadius.card,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 32,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  modalTitle: { fontSize: 17, fontFamily: FontFamily.black },
  detalleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  detalleNombre: { fontSize: 13, fontFamily: FontFamily.bold },
  detalleSubtotal: { fontSize: 13, fontFamily: FontFamily.extrabold },
  modalInfo: { borderTopWidth: 1, paddingTop: 12, marginTop: 4, gap: 6 },
  modalTotal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 14,
    marginTop: 12,
  },
  modalTotalLabel: { fontSize: 12, fontFamily: FontFamily.extrabold, letterSpacing: 0.8 },
  modalTotalValue: { fontSize: 22, fontFamily: FontFamily.black },
});
