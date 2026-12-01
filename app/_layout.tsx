import { DynamicSystemBars } from "@/components/ui/DynamicSystemBars";
import { AppErrorBoundary } from "@/components/ui/AppErrorBoundary";
import { NotificationProvider } from "@/context/NotificationContext";
import { SalesProvider } from "@/context/SalesContext";
import { TimerProvider } from "@/context/TimerContext";
import { connectivity } from "@/services/connectivity";
import { initMirror } from "@/services/mirror";
import { initOutbox } from "@/services/outbox";
import { useAuthStore } from "@/store/authStore";
import { useModoPantallaStore } from "@/store/modoPantallaStore";
import { initSentry } from "@/utils/sentry";
import logger from "@/utils/logger";
import { focusManager, QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import "expo-dev-client";
import { Slot } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Updates from "expo-updates";
import { useEffect, useState } from "react";
import { ActivityIndicator, AppState, LogBox, View } from "react-native";
import { prepareMirrorStorage } from "@/services/mirror/driver";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { configuracionesQueryOptions } from "@/services/configuraciones";
import { setExpensiveDrinkThreshold, setCardSplit, setIvaRate } from "@/hooks/utils/cuentaUtils";
import { useAppFonts } from "@/hooks/useAppFonts";
import { useAccentColor } from "@/hooks/useAccentColor";
LogBox.ignoreLogs([
  "SafeAreaView has been deprecated",
  "setBackgroundColorAsync is not supported",
  "expo-notifications functionality is not fully supported",
  "Due to changes in Androids permission requirements",
  "MediaLibrary.getAssetsAsync",
  "The final value for the useLayoutEffect",
]);

setTimeout(() => {
  void initSentry({ tracesSampleRate: 0 }).catch(() => {
    logger.debug('No se pudo inicializar el reporte de errores.');
  });
}, 0);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5,
    },
  },
});

function RuntimeConfigurationSync() {
  const userId = useAuthStore((state) => state.user?.id);
  const { data } = useQuery({
    ...configuracionesQueryOptions,
    enabled: Boolean(userId),
  });

  useEffect(() => {
    if (data?.comisiones) {
      const comisiones = data.comisiones;
      if (comisiones.threshold_producto_caro !== undefined) {
        setExpensiveDrinkThreshold(Number(comisiones.threshold_producto_caro));
      }
      if (
        comisiones.split_tarjeta_venta !== undefined &&
        comisiones.split_tarjeta_propina !== undefined
      ) {
        setCardSplit(
          Number(comisiones.split_tarjeta_venta) / 100,
          Number(comisiones.split_tarjeta_propina) / 100,
        );
      }
    }
    if (data?.facturacion?.impuesto_iva !== undefined) {
      setIvaRate(Number(data.facturacion.impuesto_iva) / 100);
    }
  }, [data]);

  return null;
}

SplashScreen.preventAutoHideAsync().catch(() => {
  logger.debug('SplashScreen.preventAutoHideAsync falló.');
});

if (!__DEV__) {
  Updates.checkForUpdateAsync()
    .then(({ isAvailable }) => {
      if (!isAvailable) return;
      return Updates.fetchUpdateAsync().then(() => Updates.reloadAsync());
    })
    .catch(() => {
    });
}

const MIRROR_STORAGE_TIMEOUT_MS = 3000;

export default function RootLayout() {
  const [storageReady, setStorageReady] = useState(false);
  const fontsReady = useAppFonts();
  // La pantalla de carga usa la misma paleta que el resto de la app, así que
  // también se tiñe con el acento del usuario.
  const loadingTheme = useAccentColor();
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let active = true;
    let settled = false;
    const markReady = (timedOut: boolean) => {
      if (!active || settled) return;
      settled = true;
      if (timedOut) {
        logger.debug('El almacenamiento offline no respondió a tiempo; se arranca sin espejo.');
      }
      initMirror();
      setStorageReady(true);
    };
    const timeout = setTimeout(() => markReady(true), MIRROR_STORAGE_TIMEOUT_MS);
    void prepareMirrorStorage().catch(() => {
      logger.debug('El almacenamiento offline no está disponible en este dispositivo.');
    }).finally(() => {
      clearTimeout(timeout);
      markReady(false);
    });
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, []);
  const isLoading = useAuthStore((state) => state.isLoading);
  const checkAuth = useAuthStore((state) => state.checkAuth);
  const cargarModoPantalla = useModoPantallaStore((state) => state.cargar);
  const modoPantallaCargado = useModoPantallaStore((state) => state.cargado);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    void cargarModoPantalla();
  }, [cargarModoPantalla]);

  useEffect(() => {
    if (isLoading || !storageReady) return;
    SplashScreen.hideAsync().catch(() => {
      logger.debug('SplashScreen.hideAsync falló.');
    });

    const startServices = () => {
      void connectivity.start();
      initOutbox();
    };

    startServices();
  }, [isLoading, storageReady]);

  if (isLoading || !storageReady || !modoPantallaCargado || !fontsReady) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: loadingTheme.backgroundColor,
        }}
      >
        <ActivityIndicator size="large" color={loadingTheme.textPrimary} />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <RuntimeConfigurationSync />
      <SafeAreaProvider>
        <NotificationProvider>
          <SalesProvider>
            <TimerProvider>
              <DynamicSystemBars />
              <AppErrorBoundary>
                <Slot />
              </AppErrorBoundary>
            </TimerProvider>
          </SalesProvider>
        </NotificationProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
