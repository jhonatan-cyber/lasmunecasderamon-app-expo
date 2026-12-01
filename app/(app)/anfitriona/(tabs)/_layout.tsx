import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useAccentColor } from "@/hooks/useAccentColor";
import { PremiumTabBar } from "@/components/ui/PremiumTabBar";
import ProfileEditModal from "@/components/shared/ProfileEditModal";
import { RegistroAsistenciaModal } from "@/components/shared/RegistroAsistenciaModal";
import {
  configuracionesQueryOptions,
  mostrarServiciosEnMenu,
} from "@/services/configuraciones";

export default function AnfitrionaTabsLayout() {
  const { bg } = useAccentColor();
  const { data: configuraciones, isPending } = useQuery(configuracionesQueryOptions);
  const mostrarServicios = mostrarServiciosEnMenu(configuraciones, isPending);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [showAsistenciaModal, setShowAsistenciaModal] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <Tabs
        tabBar={(props: any) => <PremiumTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="servicios"
          options={{
            title: "Servicios",
            href: mostrarServicios ? undefined : null,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="heart" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="comisiones"
          options={{
            title: "Comisiones",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="wallet" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: "Inicio",
            headerShown: false,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="asistencia"
          options={{
            title: "Asistencia",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="calendar" size={size} color={String(color)} />
            ),
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="anticipos"
          options={{
            title: "Anticipos",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="card" size={size} color={String(color)} />
            ),
          }}
        />
      </Tabs>

      <ProfileEditModal
        visible={profileModalVisible}
        onClose={() => setProfileModalVisible(false)}
      />

      <RegistroAsistenciaModal
        visible={showAsistenciaModal}
        onClose={() => setShowAsistenciaModal(false)}
        onRegistered={() => {
          setShowAsistenciaModal(false);
        }}
      />
    </View>
  );
}
