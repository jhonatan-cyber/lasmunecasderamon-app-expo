import VirtualizedList from "@/components/shared/VirtualizedList";
import { contentColumn, tabBarBottomPadding } from "@/constants/layout";
import { Stack, useRouter } from "expo-router";
import { useCallback, useMemo, useReducer, useRef, useState } from "react";
import { useStableCallback } from "@/hooks/useStableCallback";
import { useServiciosFinalizados } from "@/features/servicios/hooks/useServiciosFinalizados";
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { showToast as showToastLazy } from "@/utils/toast-lazy";
import { serviciosService } from "@/services/servicios";
import { formatServiceDetail } from "@/features/servicios/utils/servicioDetalle";
import {
  filterCompletedServices,
  getActiveServices,
} from "@/features/servicios/utils/serviciosLista";
import {
  initialServiciosScreenState,
  serviciosScreenReducer,
} from "@/features/servicios/utils/serviciosScreenState";
import { EmptyState } from "@/components/ui/EmptyState";
import { PremiumFAB } from "@/components/ui/PremiumFAB";
import { PremiumHeader } from "@/components/ui/PremiumHeader";
import { Tabs } from "@/components/ui/Tabs";
import { Skeleton } from "@/components/ui/Skeleton";
import { SearchBar } from "@/components/ui/SearchBar";
import { useTimer } from "@/context/TimerContext";
import type { Timer } from "@/context/types";
import { useCajaAbiertaStore } from "@/store/cajaAbiertaStore";
import { Colors } from "@/constants/theme";
import { useAccentColor } from "@/hooks/useAccentColor";
import { useResponsiveMetrics } from "@/hooks/useResponsiveMetrics";
import { BarmanOfflineBanner } from "@/components/barman/BarmanOfflineBanner";
import { OfflineStatusBanner } from "@/components/offline/OfflineStatusBanner";
import { blockOffline } from "@/utils/offlineGuard";
import { BorderRadius } from "@/constants/spacing";

import {
  ServiceCard,
  ServiciosModales,
} from "@/features/servicios/components/cajero";
import type { DetailAction } from "@/features/servicios/components/cajero/ServiceDetailModal";

type ServiciosVariant = "cajero" | "barman" | "admin";

interface CapacidadesServicios {
  soloLectura: boolean;

  sinAccionesBarman: boolean;
  muestraFinalizados: boolean;
  muestraFAB: boolean;
  rutaAtras: "/cajero" | "/(app)/barman/(tabs)";
}

const CAPACIDADES: Record<ServiciosVariant, CapacidadesServicios> = {
  cajero: {
    soloLectura: false,
    sinAccionesBarman: false,
    muestraFinalizados: true,
    muestraFAB: true,
    rutaAtras: "/cajero",
  },
  barman: {
    soloLectura: false,
    sinAccionesBarman: true,
    muestraFinalizados: false,
    muestraFAB: true,
    rutaAtras: "/(app)/barman/(tabs)",
  },
  admin: {
    soloLectura: true,
    sinAccionesBarman: false,
    muestraFinalizados: true,
    muestraFAB: false,
    rutaAtras: "/cajero",
  },
};

interface ServiciosScreenProps {
  variant: ServiciosVariant;

  hideBack?: boolean;
}

export function ServiciosScreen({ variant, hideBack }: ServiciosScreenProps) {
  const esCajero = variant === "cajero";
  const refrescarCaja = useCajaAbiertaStore((state) => state.refresh);
  const cajaIdActual = useCajaAbiertaStore(
    (state) => state.cajaInfo?.id_caja ?? null,
  );
  const esAdmin = variant === "admin";
  const capacidades = CAPACIDADES[variant];
  const { soloLectura, sinAccionesBarman } = capacidades;
  const { accentColor, accentText, isDark } = useAccentColor();
  const router = useRouter();
  const { isTablet } = useResponsiveMetrics();
  const numColumns = isTablet ? 2 : 1;
  const { timers, refreshTimers, serverOffset } = useTimer();
  const isFocused = useRef(true);

  const [state, dispatch] = useReducer(
    serviciosScreenReducer,
    initialServiciosScreenState,
  );
  const [assignmentTimer, setAssignmentTimer] = useState<Timer | null>(null);
  const {
    refreshing,
    activeTab,
    finalizados,
    finalizadosPage,
    hasMoreFinalizados,
    busquedaFinalizados,
    loadingActivos,
    loadingFinalizados,
    loadingMoreFinalizados,
    editModalVisible,
    selectedTimer,
    alertConfig,
    selectedServiceDetail,
    detailTimer,
    detailModalVisible,
  } = state;

  const { cargarMasFinalizados, fetchFinalizados, onRefresh } =
    useServiciosFinalizados({
      activeTab,
      cajaIdActual,
      dispatch,
      esCajero,
      finalizadosPage,
      hasMoreFinalizados,
      isFocused,
      loadingFinalizados,
      loadingMoreFinalizados,
      refreshTimers,
      refrescarCaja,
    });

  const colors = Colors[isDark ? "dark" : "light"];
  const cardBg = colors.card;
  const textPrimary = colors.text;
  const textSecondary = colors.textMuted;
  const borderColor = isDark ? `${accentColor}40` : colors.border;
  const theme = useMemo(
    () => ({
      bg: colors.background,
      card: cardBg,
      text: textPrimary,
      textMuted: textSecondary,
      border: borderColor,
      accent: accentColor,
      accentText,
      success: colors.success,
      danger: colors.danger,
      warning: colors.warning,
      info: colors.info,
      isDark,
    }),
    [
      isDark,
      accentColor,
      accentText,
      cardBg,
      textPrimary,
      textSecondary,
      borderColor,
      colors.background,
      colors.danger,
      colors.info,
      colors.success,
      colors.warning,
    ],
  );

  const tabsList = useMemo(() => {
    const base: { key: "activos" | "finalizados"; label: string; icon: any }[] =
      [{ key: "activos", label: "Activos", icon: "timer-outline" }];
    if (capacidades.muestraFinalizados) {
      base.push({
        key: "finalizados",
        label: "Finalizados",
        icon: "checkmark-circle-outline",
      });
    }
    return base;
  }, [capacidades.muestraFinalizados]);

  const activeServicios = useMemo(() => getActiveServices(timers), [timers]);

  const finalizadosVisibles = useMemo(
    () => filterCompletedServices(finalizados, busquedaFinalizados),
    [finalizados, busquedaFinalizados],
  );

  const showToast = (
    title: string,
    message: string,
    type: "success" | "error" = "error",
  ) => {
    showToastLazy({
      type,
      text1: title,
      text2: message,
      visibilityTime: 4000,
    });
  };

  const onFinalizar = useCallback(
    (timer: Timer) => {
      if (!blockOffline("temporizador")) return;
      dispatch({
        type: "SET_ALERT",
        payload: {
          visible: true,
          title: "Finalizar Servicio",
          message: "¿Seguro que deseas finalizar el servicio?",
          type: "danger",
          onConfirm: async () => {
            try {
              if (
                !timer.servicioId ||
                timer.servicioId === "NaN" ||
                timer.servicioId === "0"
              ) {
                showToast("Error", "ID de servicio inválido", "error");
                dispatch({ type: "CLOSE_ALERT" });
                return;
              }
              const res = await serviciosService.actualizarEstado(
                timer.servicioId,
                1,
              );
              dispatch({ type: "CLOSE_ALERT" });
              if (res.success) {
                showToastLazy({
                  type: "success",
                  text1: "Servicio Finalizado",
                });
                refreshTimers();
                fetchFinalizados();
              } else {
                showToastLazy({
                  type: "error",
                  text1: "Error",
                  text2: res.message,
                });
              }
            } catch (err: any) {
              dispatch({ type: "CLOSE_ALERT" });
              showToastLazy({
                type: "error",
                text1: "Error",
                text2: err.message || "Error al finalizar",
              });
            }
          },
        },
      });
    },
    [refreshTimers, fetchFinalizados],
  );

  const onEditar = useCallback((timer: Timer) => {
    if (!blockOffline("servicio")) return;
    dispatch({ type: "SET_EDIT_MODAL", visible: true, timer });
  }, []);

  const closeDetail = useCallback(() => {
    dispatch({ type: "SET_DETAIL_MODAL", visible: false });
  }, []);

  const onAgregarVenta = useCallback(
    (timer: Timer) => {
      router.push({
        pathname: "/cajero/nueva-venta",
        params: { servicio_id: timer.servicioId },
      } as never);
    },
    [router],
  );

  const onCambiarAnfitrionas = useCallback((timer: Timer) => {
    if (!blockOffline("servicio")) return;
    setAssignmentTimer(timer);
  }, []);

  const detalleGestionable =
    !soloLectura &&
    !sinAccionesBarman &&
    detailTimer != null &&
    [2, 3].includes(Number(detailTimer.estado));

  const detailAcciones = useMemo<DetailAction[]>(() => {
    if (!detailTimer || !detalleGestionable) return [];
    const acciones: DetailAction[] = [];
    if (esCajero) {
      acciones.push({
        key: "venta",
        label: "Agregar venta",
        icon: "cart-outline",
        onPress: () => {
          closeDetail();
          onAgregarVenta(detailTimer);
        },
      });
    }
    acciones.push({
      key: "anfitrionas",
      label: "Cambiar o liberar anfitrionas",
      icon: "people-outline",
      onPress: () => {
        closeDetail();
        onCambiarAnfitrionas(detailTimer);
      },
    });
    if (
      !detailTimer.es_temporal &&
      !detailTimer.servicio_original_id &&
      Number(detailTimer.habitacion_comision || 0) > 0
    ) {
      acciones.push({
        key: "adicional",
        label: "Servicio adicional",
        icon: "create-outline",
        onPress: () => {
          closeDetail();
          onEditar(detailTimer);
        },
      });
    }
    return acciones;
  }, [
    detailTimer,
    detalleGestionable,
    esCajero,
    closeDetail,
    onAgregarVenta,
    onCambiarAnfitrionas,
    onEditar,
  ]);

  const onFinalizarDetail =
    detalleGestionable && detailTimer
      ? () => {
          closeDetail();
          onFinalizar(detailTimer);
        }
      : undefined;

  const renderItem = useStableCallback(({ item }: { item: any }) => (
    <ServiceCard
      item={item}
      activeTab={activeTab}
      serverOffset={serverOffset}
      onFinalizar={sinAccionesBarman ? undefined : onFinalizar}
      onEditar={sinAccionesBarman ? undefined : onEditar}
      onAgregarVenta={sinAccionesBarman ? undefined : onAgregarVenta}
      onCambiarAnfitrionas={
        sinAccionesBarman ? undefined : onCambiarAnfitrionas
      }
      readOnly={soloLectura}
      sinAccionesBarman={sinAccionesBarman}
      onPress={(t) =>
        dispatch({
          type: "SET_DETAIL_MODAL",
          visible: true,
          timer: t,
          service: formatServiceDetail(t, esCajero || esAdmin),
        })
      }
      theme={theme}
    />
  ));

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <PremiumHeader
        title="Servicios"
        onBack={
          hideBack ? undefined : () => router.replace(capacidades.rutaAtras)
        }
      />
      <Tabs
        tabs={tabsList}
        activeKey={activeTab}
        onChange={(tabId) =>
          dispatch({ type: "SET_ACTIVE_TAB", payload: tabId })
        }
        accentColor={accentColor}
        cardBg={cardBg}
        textSecondary={textSecondary}
        borderColor={borderColor}
        variant="pills"
      />

      {esCajero ? (
        <OfflineStatusBanner
          pendientesHref={"/(app)/cajero/pendientes" as never}
        />
      ) : sinAccionesBarman ? (
        <BarmanOfflineBanner />
      ) : null}

      <View style={{ flex: 1 }}>
        {activeTab === "finalizados" && (
          <SearchBar
            value={busquedaFinalizados}
            onChangeText={(text) =>
              dispatch({ type: "SET_BUSQUEDA_FINALIZADOS", payload: text })
            }
            placeholder="Habitación, código, anfitriona"
            style={styles.searchContainer}
          />
        )}
        <VirtualizedList
          data={activeTab === "activos" ? activeServicios : finalizadosVisibles}
          renderItem={renderItem}
          keyExtractor={(item: any) => String(item.id ?? item.servicioId)}
          numColumns={numColumns}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={accentColor}
              colors={[accentColor]}
            />
          }
          windowSize={10}
          maxToRenderPerBatch={7}
          initialNumToRender={5}
          removeClippedSubviews={true}
          onEndReached={
            activeTab === "finalizados" ? cargarMasFinalizados : undefined
          }
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            activeTab === "finalizados" && loadingMoreFinalizados ? (
              <ActivityIndicator
                color={accentColor}
                style={{ paddingVertical: 20 }}
              />
            ) : null
          }
          ListEmptyComponent={
            loadingActivos || loadingFinalizados ? (
              <View style={{ padding: 16, gap: 12 }}>
                {[1, 2, 3].map((i) => (
                  <Skeleton
                    key={i}
                    height={96}
                    borderRadius={BorderRadius.card}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                icon="documents-outline"
                title="No hay servicios que mostrar"
              />
            )
          }
        />
      </View>

      {capacidades.muestraFAB && (
        <PremiumFAB
          icon="add"
          accessibilityLabel={
            esCajero ? "Nuevo servicio" : "Solicitar servicio"
          }
          onPress={() =>
            router.push(
              (esCajero
                ? "/cajero/nuevo-servicio"
                : "/barman/solicitar-servicio") as never,
            )
          }
          visible={
            !editModalVisible && !detailModalVisible && !alertConfig.visible
          }
        />
      )}

      <ServiciosModales
        editModalVisible={editModalVisible}
        selectedTimer={selectedTimer}
        onCloseEdit={() => dispatch({ type: "SET_EDIT_MODAL", visible: false })}
        onSuccessEdit={() => {
          refreshTimers();
          fetchFinalizados();
        }}
        alertConfig={alertConfig}
        onCloseAlert={() => dispatch({ type: "CLOSE_ALERT" })}
        detailModalVisible={detailModalVisible}
        selectedServiceDetail={selectedServiceDetail}
        detailAcciones={detailAcciones}
        onFinalizarDetail={onFinalizarDetail}
        serverOffset={serverOffset}
        onCloseDetail={closeDetail}
        assignmentTimer={assignmentTimer}
        onCloseAssignment={() => setAssignmentTimer(null)}
        theme={theme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { ...contentColumn, padding: 12, paddingBottom: tabBarBottomPadding },
  searchContainer: {
    marginHorizontal: 12,
    marginTop: 8,
  },
});
