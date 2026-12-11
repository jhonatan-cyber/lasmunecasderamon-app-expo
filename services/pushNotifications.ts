import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Haptics from "expo-haptics";
import type * as NotificationsType from "expo-notifications";
import * as Speech from "expo-speech";
import { Platform, Vibration } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClientSafe } from '@/api/client-safe';

import logger from '@/utils/logger';

const VOICE_ALERTS_KEY = 'voice_alerts_enabled';

export async function isVoiceAlertsEnabled(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(VOICE_ALERTS_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export async function setVoiceAlertsEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(VOICE_ALERTS_KEY, enabled ? 'true' : 'false');
  } catch (e) {
    logger.fetchError(e, { context: 'PushNotifications:setVoiceAlerts' });
  }
}

type NotificationsModule = typeof NotificationsType;

let cachedNotifications: NotificationsModule | null | undefined;

function getNotifications(): NotificationsModule | null {
  if (cachedNotifications !== undefined) return cachedNotifications;

  try {
    if (Constants.appOwnership === "expo") {
      cachedNotifications = null;
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("expo-notifications") as NotificationsModule & { default?: NotificationsModule };
    cachedNotifications = mod?.default ?? mod ?? null;
    return cachedNotifications;
  } catch {
    cachedNotifications = null;
    return null;
  }
}

export function isPushAvailable(): boolean {
  return getNotifications() != null;
}

export const ANDROID_NOTIFICATION_CHANNEL_ID = "alertas";

export const NOTIFICATION_VIBRATION_PATTERN = [0, 250, 250, 250];

async function ensureAndroidNotificationChannel(N: NotificationsModule): Promise<void> {
  if (Platform.OS !== "android") return;
  await N.setNotificationChannelAsync(ANDROID_NOTIFICATION_CHANNEL_ID, {
    name: "Alertas",
    description: "Pedidos, solicitudes y avisos del local",
    importance: N.AndroidImportance.MAX,
    sound: "default",
    vibrationPattern: NOTIFICATION_VIBRATION_PATTERN,
    enableVibrate: true,
    lightColor: "#E11D48",
    enableLights: true,
  });
}

interface ConstantsWithExpoConfig {
  appOwnership: string | null;
  easConfig?: { projectId?: string };
  expoConfig?: {
    extra?: {
      eas?: {
        projectId?: string;
      };
    };
  };
}
export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {

  const isExpoGo = Constants.appOwnership === "expo";

  if (isExpoGo) {
    return null;
  }

  const N = getNotifications();
  if (!N) return null;

  let token: string | null = null;

  if (Device.isDevice) {
    const { status: existingStatus } =
      await N.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await N.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      return null;
    }

    const constants = Constants as unknown as ConstantsWithExpoConfig;
    const projectId =
      constants.expoConfig?.extra?.eas?.projectId ||
      constants.easConfig?.projectId;

    if (!projectId) {

      return null;
    }

    try {
      const expoToken = await N.getExpoPushTokenAsync({
        projectId,
      });
      token = expoToken.data;
      if (token) {
        await saveTokenToServer(token);
      }
    } catch (e) {
      logger.captureException(e, { context: 'PushNotifications:getPushToken' });
    }
  } else {
    logger.info("Se debe usar un dispositivo físico para notificaciones push");
  }

  if (Platform.OS === "android") {
    try {
      await ensureAndroidNotificationChannel(N);
    } catch (e) {
      logger.debug("[PushNotifications] No se pudo crear canal Android", { e });
    }
  }

  return token;
}

async function saveTokenToServer(token: string) {
  try {
    const response = await apiClientSafe("/notifications", {
      method: "POST",
      body: JSON.stringify({
        token,
        deviceType: Platform.OS,
      }),
    });

    if (response.success) {

    } else {
      logger.error("❌ Error registrando push token:", { message: response.message });
    }
  } catch (error) {
    logger.captureException(error, { context: 'PushNotifications:saveToken' });
  }
}

export async function triggerNotificationEffects(
  title: string,
  body: string,
  role?: string,
  isPriority: boolean = false
) {
  try {

    if (isPriority) {

      Vibration.vibrate([0, 500, 200, 500, 200, 500]);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }

const roleLower = (role || "").toLowerCase();
    if (roleLower === "cajero" || roleLower === "administrador" || roleLower === "garzon" || roleLower === "barman") {

if (await isVoiceAlertsEnabled()) {
        const textToSpeak = `${title}. ${body}`;
        Speech.speak(textToSpeak, {
          language: "es-ES",
          pitch: 1.0,
          rate: 0.9,
        });
      }
    }
  } catch (error) {
    logger.captureException(error, { context: 'PushNotifications:roleLower' });
  }
}

export function configureNotifications() {
  const N = getNotifications();
  if (!N) return;
  try {
    N.setNotificationHandler({
      handleNotification: async (_notification: NotificationsType.Notification) => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,

priority: N.AndroidNotificationPriority.MAX,
      }),
    });
  } catch (e) {
    logger.debug("[PushNotifications] configureNotifications omitido (Expo Go)", { e });
  }

void ensureAndroidNotificationChannel(N).catch((e) => {
    logger.debug("[PushNotifications] No se pudo crear canal Android", { e });
  });
}

export async function scheduleLocalNotificationAsync(
  title: string,
  body: string,
  data?: Record<string, unknown>,
): Promise<void> {
  const N = getNotifications();
  if (!N) return;
  try {
    await N.scheduleNotificationAsync({
      content: {
        title,
        body,

sound: "default",
        vibrate: NOTIFICATION_VIBRATION_PATTERN,
        priority: N.AndroidNotificationPriority.MAX,
        data: data ?? { data: "local" },
      },

      trigger: Platform.OS === "android" ? { channelId: ANDROID_NOTIFICATION_CHANNEL_ID } : null,
    });
  } catch {

  }
}

export function addNotificationReceivedListener(
  cb: (n: NotificationsType.Notification) => void,
): { remove: () => void } | null {
  const N = getNotifications();
  if (!N) return null;
  try {
    return N.addNotificationReceivedListener(cb);
  } catch {
    return null;
  }
}

export function addNotificationResponseReceivedListener(
  cb: (r: NotificationsType.NotificationResponse) => void,
): { remove: () => void } | null {
  const N = getNotifications();
  if (!N) return null;
  try {
    return N.addNotificationResponseReceivedListener(cb);
  } catch {
    return null;
  }
}

