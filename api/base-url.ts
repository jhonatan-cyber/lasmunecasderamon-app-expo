import Constants from "expo-constants";
import { Platform } from "react-native";
import {
  PROD_API_BASE_URL,
  API_PREFIX,
  WEB_PORT,
} from "@lasmunecasderamon/config";
import logger from "@/utils/logger";

const LOOPBACK_HOSTS = ["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"];

const ANDROID_EMULATOR_HOST = "10.0.2.2";

export const isLoopbackHost = (hostname: string): boolean =>
  LOOPBACK_HOSTS.includes(hostname.trim().toLowerCase());

const authorityOf = (value: string): string =>
  value.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").split(/[/?#]/)[0] ?? "";

export const parseBaseUrl = (value: string): { host: string; port: string | null } => {
  const [host, port] = authorityOf(value).split(":");
  return { host: host ?? "", port: port || null };
};

export const pickDevHost = ({
  platform,
  devServerHost,
  webHostname,
}: {
  platform: string;
  devServerHost?: string | null;
  webHostname?: string | null;
}): string => {
  if (platform === "web") return webHostname || "localhost";
  if (devServerHost && !isLoopbackHost(devServerHost)) return devServerHost;
  return platform === "android" ? ANDROID_EMULATOR_HOST : "localhost";
};

export const pickBaseUrl = ({
  isDev,
  envUrl,
  platform,
  devServerHost,
  webOrigin,
}: {
  isDev: boolean;
  envUrl?: string | null;
  platform: string;
  devServerHost?: string | null;
  webOrigin?: string | null;
}): string => {
  const configured = envUrl?.trim();

  if (platform === "web") return webOrigin || PROD_API_BASE_URL;

  if (!isDev) return configured || PROD_API_BASE_URL;

if (configured && !isLoopbackHost(parseBaseUrl(configured).host)) return configured;

const port = (configured && parseBaseUrl(configured).port) || WEB_PORT;
  const host = pickDevHost({ platform, devServerHost });

  return `http://${host}:${port}`;
};

const currentDevServerHost = (): string | null => {
  const hostCandidates = [
    (Constants as any)?.expoConfig?.hostUri,
    (Constants as any)?.expoGoConfig?.debuggerHost,
    (Constants as any)?.manifest2?.extra?.expoGo?.debuggerHost,
    (Constants as any)?.manifest?.debuggerHost,
    (Constants as any)?.manifest?.hostUri,
    (Constants as any)?.linkingUri,
  ].filter(Boolean) as string[];

  return hostCandidates.map((value) => authorityOf(value).split(":")[0] ?? "").find(Boolean) ?? null;
};

export const resolveBaseUrl = (): string =>
  pickBaseUrl({
    isDev: __DEV__,
    envUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
    platform: Platform.OS,
    devServerHost: currentDevServerHost(),
    webOrigin: typeof window !== "undefined" ? window.location?.origin ?? null : null,
  });

export const BASE_URL = resolveBaseUrl();
export const API_URL = `${BASE_URL}${API_PREFIX}`;

export const getBaseUrl = resolveBaseUrl;

if (__DEV__) {
  logger.debug("API base URL", { baseUrl: BASE_URL, apiUrl: API_URL });
}
