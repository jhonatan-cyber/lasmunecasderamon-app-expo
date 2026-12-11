import { AppState } from 'react-native';
import { scheduleLocalNotificationAsync } from '@/services/pushNotifications';

export async function notifyInBackground(title: string, body: string): Promise<void> {
  if (AppState.currentState === 'active') return;
  await scheduleLocalNotificationAsync(title, body);
}
