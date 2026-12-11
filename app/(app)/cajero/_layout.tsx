import { Redirect, Stack, useSegments } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { isAdminRole, isBarmanRole } from "@/utils/userRole";
import { rutaExigeAdmin } from "@/utils/adminGate";
import { useAccentColor } from "@/hooks/useAccentColor";
import { useCajaAbierta } from "@/hooks/useCajaAbierta";
import { rutaRequiereCajaAbierta } from "@/utils/cajaGate";
import { useModoPantallaStore } from "@/store/modoPantallaStore";
import { GlobalTimerAlert } from "@/components/cajero/GlobalTimerAlert";

export default function CajeroLayout() {
  const { isDark } = useAccentColor();
  const user = useAuthStore((state) => state.user);
  const { bloqueado } = useCajaAbierta();
  const enModoPantalla = useModoPantallaStore((state) => state.activo);
  const segmentos = useSegments();

  if (isBarmanRole(user)) return <Redirect href="/(app)/barman/(tabs)" />;

  if (rutaExigeAdmin(segmentos) && !isAdminRole(user)) {
    return <Redirect href="/(app)/cajero/(tabs)" />;
  }
  if (bloqueado && rutaRequiereCajaAbierta(segmentos) && !isAdminRole(user)) {
    return <Redirect href="/(app)/cajero/(tabs)" />;
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: isDark ? "#000000" : "#FFFFFF" },
          headerTintColor: isDark ? "#FFFFFF" : "#000000",
          headerTitleStyle: { fontWeight: "700" },
        }}
      >
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="personal"
          options={{ title: "Personal", headerShown: false }}
        />
        <Stack.Screen name="perfil" options={{ title: "Mi Perfil", headerShown: false }} />
        <Stack.Screen
          name="administrativo"
          options={{ title: "Resumen Personal", headerShown: false }}
        />
        <Stack.Screen
          name="resumen"
          options={{ title: "Resumen", headerShown: false }}
        />
        <Stack.Screen
          name="asistencia-resumen"
          options={{ title: "Asistencia", headerShown: false }}
        />
        <Stack.Screen
          name="gratificaciones"
          options={{ title: "Gratificaciones", headerShown: false }}
        />
        <Stack.Screen
          name="caja"
          options={{ title: "Estado de caja", headerShown: false, orientation: 'all' }}
        />
        <Stack.Screen
          name="asistencia-local"
          options={{ title: "Asistencia en el local", headerShown: false }}
        />
        <Stack.Screen
          name="compras"
          options={{ title: "Compras", headerShown: false }}
        />
        <Stack.Screen
          name="nueva-compra"
          options={{ title: "Nueva compra", headerShown: false }}
        />
        <Stack.Screen
          name="reposicion"
          options={{ title: "Orden de compra", headerShown: false }}
        />
        <Stack.Screen
          name="pagos"
          options={{ title: "Pagos a trabajadores", headerShown: false }}
        />
        <Stack.Screen
          name="anticipos-admin"
          options={{ title: "Anticipos", headerShown: false }}
        />
        <Stack.Screen
          name="horas-extras"
          options={{ title: "Horas Extras", headerShown: false }}
        />
        <Stack.Screen
          name="pares"
          options={{ title: "Pares", headerShown: false }}
        />
        <Stack.Screen
          name="ventas"
          options={{ title: "Ventas", headerShown: false }}
        />
        <Stack.Screen name="solicitudes" options={{ title: "Solicitudes", headerShown: false }} />
        <Stack.Screen
          name="pendientes"
          options={{ title: "Pendientes", headerShown: false }}
        />
        <Stack.Screen
          name="nueva-venta"
          options={{ title: "Nueva Venta", headerShown: false }}
        />
        <Stack.Screen
          name="nuevo-servicio"
          options={{ title: "Nuevo Servicio", headerShown: false }}
        />
        <Stack.Screen
          name="servicios"
          options={{ title: "Servicios Activos", headerShown: false }}
        />
        <Stack.Screen
          name="clientes"
          options={{ title: "Clientes", headerShown: false }}
        />
        <Stack.Screen
          name="covers"
          options={{ title: "Covers", headerShown: false }}
        />
        <Stack.Screen
          name="entradas"
          options={{ title: "Entradas", headerShown: false }}
        />
        <Stack.Screen
          name="configuracion-asistencia"
          options={{ title: "Configuración", headerShown: false }}
        />
        <Stack.Screen
          name="pantalla-asistencia"
          options={{ title: "Asistencia", headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="analytics"
          options={{ title: "Analíticas", headerShown: false }}
        />
        <Stack.Screen
          name="financieros"
          options={{ title: "Financieros", headerShown: false }}
        />
      </Stack>
      {!enModoPantalla && <GlobalTimerAlert />}
    </>
  );
}
