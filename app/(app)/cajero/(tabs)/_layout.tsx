import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from "expo-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PremiumTabBar } from "@/components/ui/PremiumTabBar";
import ProfileEditModal from "@/components/shared/ProfileEditModal";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import {
  configuracionesQueryOptions,
  mostrarServiciosEnMenu,
} from "@/services/configuraciones";

export default function CajeroTabsLayout() {
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const esAdmin = useIsAdmin();
  const { data: configuraciones, isPending } = useQuery(configuracionesQueryOptions);
  const mostrarServicios = mostrarServiciosEnMenu(configuraciones, isPending);

const soloAdminOculto = { href: esAdmin ? null : undefined };

const soloCajeroOculto = { href: esAdmin ? undefined : null };

  return (
    <>
      <Tabs
        tabBar={(props: any) => <PremiumTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="asistencia"
          options={{
            ...soloAdminOculto,
            title: "Asistencia",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="calendar" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="anticipos"
          options={{
            ...soloAdminOculto,
            title: "Anticipos",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="card" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="caja"
          options={{
            ...soloCajeroOculto,
            title: "Caja",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="cash" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="ventas"
          options={{
            ...soloCajeroOculto,
            title: "Ventas",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="cart" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: "Inicio",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="servicios"
          options={{

            href: esAdmin && mostrarServicios ? undefined : null,
            title: "Servicios",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="bed" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="compras"
          options={{

            href: esAdmin && !mostrarServicios ? undefined : null,
            title: "Compras",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="bag-handle" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="asistencia-local"
          options={{
            ...soloCajeroOculto,
            title: "Asistencia",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="people" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="propinas"
          options={{
            ...soloAdminOculto,
            title: "Propinas",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="cash" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="extras"
          options={{
            ...soloAdminOculto,
            title: "Extras",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="time" size={size} color={String(color)} />
            ),
          }}
        />
      </Tabs>

      <ProfileEditModal
        visible={profileModalVisible}
        onClose={() => setProfileModalVisible(false)}
      />
    </>
  );
}
