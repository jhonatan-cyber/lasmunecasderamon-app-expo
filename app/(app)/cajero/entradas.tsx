import { Redirect } from 'expo-router';

import GarzonEntradasScreen from '@/features/entradas/screens/GarzonEntradasScreen';
import { useAuthStore } from '@/store/authStore';
import { isAdminRole, isCajeroRole } from '@/utils/userRole';

export default function CajeroEntradasRoute() {
  const user = useAuthStore((state) => state.user);

  if (isCajeroRole(user) && !isAdminRole(user)) return <Redirect href="/(app)/cajero/(tabs)" />;

  return <GarzonEntradasScreen />;
}
