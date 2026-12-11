import VirtualizedList from "@/components/shared/VirtualizedList";
import { contentColumn, tabBarBottomPadding } from "@/constants/layout";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PremiumAlert } from '@/components/ui/PremiumAlert';
import { PremiumHeader } from '@/components/ui/PremiumHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { OfflineStatusBanner } from '@/components/offline/OfflineStatusBanner';
import { PremiumFAB } from '@/components/ui/PremiumFAB';
import { useTimer } from '@/context/TimerContext';
import { useVentasScreen } from '@/features/ventas/hooks/useVentasScreen';
import { useHistorialVentas } from '@/features/ventas/hooks/useHistorialVentas';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useAccentColor } from '@/hooks/useAccentColor';
import { useResponsiveMetrics } from '@/hooks/useResponsiveMetrics';
import { useCajaAbiertaStore } from '@/store/cajaAbiertaStore';
import {
  VentaCard,
  VentaDetailModal,
  VentaAnulacionModal,
  VentaActionSheet,
  VentasSkeleton,
  VentaCardSkeleton,
  VentasFiltersModal,
  type VentasStatusFilter,
  type VentasPaymentFilter,
  type VentasSortBy,
  type VentasSortOrder,
} from '@/features/ventas/components/ventas';
import { VentasSearchFilterBar } from '@/features/ventas/components/ventas/VentasSearchFilterBar';
import { VentasModeTabs } from '@/features/ventas/components/ventas/VentasModeTabs';
import {
  countActiveVentasFilters,
  filterAndSortVentas,
} from '@/features/ventas/utils/ventasList';

const VENTA_SKELETON_ITEMS = [1, 2, 3, 4];

export default function VentasScreen({ hideBack }: { hideBack?: boolean }) {
  const {
    accentColor,
    accentText,
    gradientColors,
    isDark,
    bg,
    cardBg,
    textPrimary,
    textSecondary,
    borderColor,
    semanticColors,
  } = useAccentColor();
  const esAdmin = useIsAdmin();
  const cajaAbierta = useCajaAbiertaStore((state) => state.cajaAbierta);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isTablet } = useResponsiveMetrics();
  const numColumns = isTablet ? 2 : 1;
  const { timers, serverOffset } = useTimer();

  const [adminView, setAdminView] = React.useState<'hoy' | 'historial'>('hoy');
  const [selectedClosedCajaId, setSelectedClosedCajaId] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<VentasStatusFilter>('all');
  const [paymentFilter, setPaymentFilter] = React.useState<VentasPaymentFilter>('all');
  const [sortBy, setSortBy] = React.useState<VentasSortBy>('fecha_crea');
  const [sortOrder, setSortOrder] = React.useState<VentasSortOrder>('desc');
  const [filtersVisible, setFiltersVisible] = React.useState(false);

  const isHistorialMode = esAdmin && adminView === 'historial';

  const {
    loading,
    refreshing,
    ventasList,
    loadingSales,
    selectedVenta,
    loadingDetail,
    modalVisible,
    actionSheetVisible,
    activeVenta,
    anulacionModalVisible,
    motivoAnulacion,
    montoAnulacion,
    anulandoVenta,
    activeTab,
    alertConfig,
    onRefresh,
    setActiveTab,
    setAlertConfig,
    setModalVisible,
    setActionSheetVisible,
    setMotivoAnulacion,
    setMontoAnulacion,
    handleOpenActionSheet,
    handleVerDetalles,
    handleFinalizarVenta,
    handleAnularVenta,
    openAnulacionModal,
    closeAnulacionModal,
    formatMontoInput,
    getVentaId,
    fromCache,
  } = useVentasScreen();

  const {
    closedCajas,
    ventas: historialVentas,
    total: historialTotal,
    loading: historialLoading,
    refreshing: historialRefreshing,
    loadingMore: historialLoadingMore,
    error: historialError,
    selectedVenta: historialSelectedVenta,
    loadingDetail: historialLoadingDetail,
    modalVisible: historialModalVisible,
    setModalVisible: setHistorialModalVisible,
    onRefresh: onRefreshHistorial,
    loadMore: loadMoreHistorial,
    retry: retryHistorial,
    handleVerDetalles: handleVerDetallesHistorial,
  } = useHistorialVentas({
    enabled: esAdmin,
    active: isHistorialMode,
    statusFilter,
    selectedCajaId: selectedClosedCajaId,
  });

  const activeVentaTimers = React.useMemo(
    () => timers.filter((timer) => timer.tipoTransaccion === "venta"),
    [timers],
  );
  const activeTimerServiceIds = React.useMemo(
    () => new Set(activeVentaTimers.map((timer) => String(timer.servicioId))),
    [activeVentaTimers],
  );
  const processSales = React.useMemo(
    () => ventasList.filter((venta) =>
      venta.estado === 2 || activeTimerServiceIds.has(String(getVentaId(venta))),
    ),
    [activeTimerServiceIds, getVentaId, ventasList],
  );
  const activeFilterCount = countActiveVentasFilters({
    statusFilter,
    paymentFilter,
    sortBy,
    sortOrder,
  });

  const clearFilters = React.useCallback(() => {
    setStatusFilter('all');
    setPaymentFilter('all');
    setSortBy('fecha_crea');
    setSortOrder('desc');
  }, []);

  const showingSkeletonRows = isHistorialMode ? historialLoading : loadingSales;

  const listData = React.useMemo(
    () => {
      if (showingSkeletonRows) return VENTA_SKELETON_ITEMS;

      const base = isHistorialMode
        ? historialVentas
        : activeTab === "historial"
          ? ventasList
          : processSales;
      return filterAndSortVentas(
        base,
        { searchQuery, statusFilter, paymentFilter, sortBy, sortOrder },
        getVentaId,
      );
    },
    [
      showingSkeletonRows,
      isHistorialMode,
      historialVentas,
      activeTab,
      processSales,
      ventasList,
      searchQuery,
      statusFilter,
      paymentFilter,
      sortBy,
      sortOrder,
      getVentaId,
    ],
  );

  const handleCardPress = React.useCallback(
    (item: any) => {
      if (!esAdmin) {
        handleOpenActionSheet(item);
        return;
      }
      const ventaId = getVentaId(item);
      if (!ventaId) return;
      if (isHistorialMode) {
        handleVerDetallesHistorial(ventaId);
      } else {
        handleVerDetalles(ventaId);
      }
    },
    [
      esAdmin,
      isHistorialMode,
      getVentaId,
      handleOpenActionSheet,
      handleVerDetalles,
      handleVerDetallesHistorial,
    ],
  );

  const renderVentaCard = React.useCallback(({ item }: { item: any }) => {
    return (
      <VentaCard
        item={item}
        accentColor={accentColor}
        cardBg={cardBg}
        borderColor={borderColor}
        textPrimary={textPrimary}
        textSecondary={textSecondary}
        isDark={isDark}
        onPress={handleCardPress}
        onFinalizar={esAdmin ? undefined : handleFinalizarVenta}
        timers={timers}
        serverOffset={serverOffset}
        getVentaId={getVentaId}
      />
    );
  }, [accentColor, borderColor, cardBg, esAdmin, getVentaId, handleCardPress, handleFinalizarVenta, isDark, serverOffset, timers, textPrimary, textSecondary]);

  if (loading && !isHistorialMode) {
    return (
      <VentasSkeleton
        bg={bg}
        cardBg={cardBg}
        borderColor={borderColor}
        gradientColors={gradientColors}
        insets={insets}
        isTablet={isTablet}
      />
    );
  }

  const headerSubtitle =
    !isHistorialMode && fromCache
      ? "Datos guardados en el dispositivo"
      : esAdmin
        ? isHistorialMode
          ? historialTotal > 0
            ? `${historialTotal} ventas · ${closedCajas.length} cajas cerradas`
            : "Historial completo de ventas"
          : activeTab === "historial"
            ? "Ventas de la caja abierta"
            : "Ventas activas de la caja abierta"
        : activeTab === "historial"
          ? "Historial de transacciones"
          : "Ventas activas en tiempo real";

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <PremiumHeader
        title="Ventas"
        subtitle={headerSubtitle}
        connectionStatus={
          !isHistorialMode && fromCache
            ? { isConnected: false, label: 'Modo Offline' }
            : undefined
        }
        onBack={hideBack ? undefined : () => router.replace("/cajero/(tabs)" as any)}
      />

      <OfflineStatusBanner pendientesHref={'/(app)/cajero/pendientes' as never} />

      <VentasModeTabs
        esAdmin={esAdmin}
        adminView={adminView}
        activeTab={activeTab}
        activeVentaCount={activeVentaTimers.length}
        closedCajas={closedCajas}
        selectedCajaId={selectedClosedCajaId}
        onAdminViewChange={setAdminView}
        onActiveTabChange={setActiveTab}
        onSelectCaja={setSelectedClosedCajaId}
        accentColor={accentColor}
        accentText={accentText}
        cardBg={cardBg}
        textSecondary={textSecondary}
        borderColor={borderColor}
        isTablet={isTablet}
        isDark={isDark}
      />

      <VentasSearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeFilterCount={activeFilterCount}
        onOpenFilters={() => setFiltersVisible(true)}
      />

      {isHistorialMode && historialError && historialVentas.length === 0 ? (
        <ErrorState
          title="No pudimos cargar el historial"
          message={historialError}
          onRetry={retryHistorial}
        />
      ) : (
        <VirtualizedList
          data={listData as any}
          keyExtractor={(item: any, index: number) =>
            String(getVentaId(item) ?? item?.codigo ?? `venta-${index}`)
          }
          renderItem={
            showingSkeletonRows
              ? () => <VentaCardSkeleton isTablet={isTablet} cardBg={cardBg} borderColor={borderColor} />
              : renderVentaCard
          }
          numColumns={numColumns}
          contentContainerStyle={[styles.listContainer, isTablet && { paddingHorizontal: 12 }]}
          refreshControl={
            <RefreshControl
              refreshing={isHistorialMode ? historialRefreshing : refreshing}
              onRefresh={isHistorialMode ? onRefreshHistorial : onRefresh}
              tintColor={accentColor}
            />
          }
          windowSize={10}
          maxToRenderPerBatch={7}
          initialNumToRender={5}
          removeClippedSubviews={true}
          onEndReached={isHistorialMode ? loadMoreHistorial : undefined}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isHistorialMode && historialLoadingMore ? (
              <ActivityIndicator color={accentColor} style={{ paddingVertical: 20 }} />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="receipt-outline"
              title={
                searchQuery || activeFilterCount > 0
                  ? "No se encontraron ventas"
                  : isHistorialMode
                    ? "No hay ventas en el historial"
                    : esAdmin && cajaAbierta === false
                      ? "No hay caja abierta"
                      : "No hay ventas registradas"
              }
            />
          }
        />
      )}

      <VentaDetailModal
        visible={isHistorialMode ? historialModalVisible : modalVisible}
        onClose={() =>
          isHistorialMode
            ? setHistorialModalVisible(false)
            : setModalVisible(false)
        }
        loadingDetail={isHistorialMode ? historialLoadingDetail : loadingDetail}
        selectedVenta={isHistorialMode ? historialSelectedVenta : selectedVenta}
        accentColor={accentColor}
        cardBg={cardBg}
        borderColor={borderColor}
        textPrimary={textPrimary}
        textSecondary={textSecondary}
        isDark={isDark}
      />

      {!esAdmin && (
        <>
          <VentaAnulacionModal
            visible={anulacionModalVisible}
            onClose={closeAnulacionModal}
            activeVenta={activeVenta}
            montoAnulacion={montoAnulacion}
            onMontoChange={(value) => setMontoAnulacion(formatMontoInput(value))}
            motivoAnulacion={motivoAnulacion}
            onMotivoChange={setMotivoAnulacion}
            anulandoVenta={anulandoVenta}
            onAnular={handleAnularVenta}
            formatMontoInput={formatMontoInput}
            accentColor={accentColor}
            cardBg={cardBg}
            borderColor={borderColor}
            textPrimary={textPrimary}
            textSecondary={textSecondary}
            isDark={isDark}
            dangerColor={semanticColors.error}
          />

          <VentaActionSheet
            visible={actionSheetVisible}
            onClose={() => setActionSheetVisible(false)}
            activeVenta={activeVenta}
            onVerDetalles={() => {
              const ventaId = getVentaId(activeVenta);
              if (ventaId) handleVerDetalles(ventaId);
            }}
            onSolicitarAnulacion={openAnulacionModal}
            accentColor={accentColor}
            dangerColor={semanticColors.error}
          />

          <PremiumFAB
            icon={activeTab === "historial" ? "cart-outline" : "home-outline"}
            accessibilityLabel="Nueva venta"
            onPress={() => router.push("/cajero/nueva-venta")}
            visible={true}
          />
        </>
      )}

      <VentasFiltersModal
        visible={filtersVisible}
        onClose={() => setFiltersVisible(false)}
        statusFilter={statusFilter}
        paymentFilter={paymentFilter}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onStatusChange={setStatusFilter}
        onPaymentChange={setPaymentFilter}
        onSortByChange={setSortBy}
        onSortOrderChange={setSortOrder}
        onClear={clearFilters}
      />

      <PremiumAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onConfirm={alertConfig.onConfirm}
        onCancel={alertConfig.onCancel || (() => setAlertConfig((prev) => ({ ...prev, visible: false })))}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText || "Confirmar"}
        cancelText="Cancelar"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContainer: { ...contentColumn, paddingVertical: 16, paddingHorizontal: 16, paddingBottom: tabBarBottomPadding },
});
