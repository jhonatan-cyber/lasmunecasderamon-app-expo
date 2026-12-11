import {
    setForbiddenHandler,
    setSessionConfirmedHandler,
    setTokenInMemory,
    setUnauthorizedHandler,
} from '@/api/token';
import { authService, usersService } from '@/services';
import logger from '@/utils/logger';
import {
    createOfflineSession,
    isOfflineSessionValid,
    OFFLINE_SESSION_STORAGE_KEY,
    parseOfflineSession,
    serializeOfflineSession,
    shouldRefreshOfflineSession,
} from '@/utils/offlineSession';
import { TokenStorage } from '@/utils/tokenStorage';
import { loginSchema, serverUserSchema } from '@lasmunecasderamon/validations';
import type { AuthState, LoginPayload, LoginResponse, User } from './authTypes';
import { createBiometricActions } from './auth/biometricActions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export type { TempAuthData, User } from './authTypes';

const AUTH_CHECK_TIMEOUT_MS = 2000;

export const useAuthStore = create<AuthState>((set, get) => {

    setUnauthorizedHandler(() => {
        if (get().user !== null) {
            set({ sessionExpired: true });
        }
    });

let forbiddenCheckInFlight = false;
    setForbiddenHandler(() => {
        if (get().user === null || forbiddenCheckInFlight) return;
        forbiddenCheckInFlight = true;
        void get().refreshUser().then((ok) => {
            forbiddenCheckInFlight = false;
            if (!ok) set({ sessionExpired: true });
        }).catch(() => {
            forbiddenCheckInFlight = false;
            set({ sessionExpired: true });
        });
    });

setSessionConfirmedHandler(() => {
        const { user, offlineSession } = get();
        if (shouldRefreshOfflineSession(offlineSession, user?.id)) {
            void get().startOfflineSession();
        }
    });

    return {
        user: null,
        token: null,
        isLoading: true,
        sessionExpired: false,
        offlineSession: null,
        isBiometricEnabled: false,
        biometricType: null,
        isBiometricAvailable: false,
        biometricoFacialEnrolled: false,
        setBiometricoFacialEnrolled: (enrolled) => set({ biometricoFacialEnrolled: enrolled }),

        clearSessionExpired: () => set({ sessionExpired: false }),

        loadOfflineSession: async () => {
            try {
                const raw = await AsyncStorage.getItem(OFFLINE_SESSION_STORAGE_KEY);
                const parsed = parseOfflineSession(raw);
                const currentUser = get().user;

if (parsed && currentUser && parsed.userId !== currentUser.id) {
                    await AsyncStorage.removeItem(OFFLINE_SESSION_STORAGE_KEY);
                    set({ offlineSession: null });
                    return null;
                }

                set({ offlineSession: parsed });
                return parsed;
            } catch (error) {
                logger.captureException(error, { context: 'authStore:loadOfflineSession' });
                return null;
            }
        },

        startOfflineSession: async (now = Date.now()) => {
            const session = createOfflineSession(get().user?.id, now);
            if (!session) return;

            try {
                await AsyncStorage.setItem(
                    OFFLINE_SESSION_STORAGE_KEY,
                    serializeOfflineSession(session)
                );
            } catch (error) {
                logger.captureException(error, { context: 'authStore:startOfflineSession' });
            }

set({ offlineSession: session });
        },

        clearOfflineSession: async () => {
            try {
                await AsyncStorage.removeItem(OFFLINE_SESSION_STORAGE_KEY);
            } catch (error) {
                logger.captureException(error, { context: 'authStore:clearOfflineSession' });
            }
            set({ offlineSession: null });
        },

        canWorkOffline: (now = Date.now()) => isOfflineSessionValid(get().offlineSession, now),

        clearForcePasswordChange: async () => {
            const currentUser = get().user;
            if (!currentUser?.forcePasswordChange) return;
            const updatedUser = { ...currentUser, forcePasswordChange: false };
            await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
            set({ user: updatedUser });
        },

        tempAuthData: null,
        setTempAuthData: (data) => set({ tempAuthData: data }),

        ...createBiometricActions((partial) => set(partial)),

        login: async (username, password, codigo, qr_token) => {
            try {
                const payload: LoginPayload = {};

                if (qr_token) {
                    payload.qr_token = qr_token;
                } else {
                    let emailToSend = username.trim();
                    if (!emailToSend.includes('@')) {
                        emailToSend = `${emailToSend}@lasmuñecasderamon.com`;
                    }

const parsed = loginSchema.safeParse({
                        email: emailToSend,
                        password,
                    });
                    if (!parsed.success) {
                        const firstError = parsed.error.issues[0]?.message || 'Credenciales inválidas';
                        throw new Error(firstError);
                    }

                    payload.email = parsed.data.email;
                    payload.password = parsed.data.password;
                }

                if (codigo) {
                    payload.codigo = codigo;
                }

                const response = await authService.login(payload);
                const authData = response as unknown as LoginResponse;

                if (authData.requiereCodigo) {
                    return { requiereCodigo: true, user: authData.user };
                }

                if (!authData.success && !authData.token) {
                    throw new Error(authData.message || 'Error en autenticación');
                }

                const { token, user, asistenciaRegistrada = false } = authData;
                await TokenStorage.saveToken(token!);

                if (authData.refreshToken) {
                    await TokenStorage.saveRefreshToken(authData.refreshToken);
                }
                await AsyncStorage.setItem('user', JSON.stringify(user));

                setTokenInMemory(token!);
                set({ user: user!, token, tempAuthData: null, biometricoFacialEnrolled: Boolean(user?.biometrico_facial) });

                await get().startOfflineSession();

                return {
                    requiereCodigo: false,
                    asistenciaRegistrada,
                    forcePasswordChange: user?.forcePasswordChange,
                };
            } catch (error: unknown) {
                if (error instanceof Error) throw error;
                throw new Error('Error desconocido en autenticación');
            }
        },

        logout: async () => {

const refreshToken = await TokenStorage.getRefreshToken().catch(() => null);
            try {
                await authService.logout(refreshToken);
            } catch (e) {
                logger.error('API Logout failed', { error: e });
            }
            await TokenStorage.removeTokens();
            await AsyncStorage.removeItem('user');
            const { useCartStore } = await import('./cartStore');
            useCartStore.getState().clearCart();
            await get().clearOfflineSession();

await get().removeCredentials().catch(() => {
                logger.debug('No se pudieron eliminar las credenciales biométricas al cerrar sesión.');
            });
            setTokenInMemory(null);
            set({ user: null, token: null, sessionExpired: false });
        },

        checkAuth: async () => {
            try {
                const withTimeout = <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
                    let timeoutHandle: ReturnType<typeof setTimeout>;
                    const timeoutPromise = new Promise<T>((_, reject) => {
                        timeoutHandle = setTimeout(() => reject(new Error('Timeout')), timeoutMs);
                    });
                    return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutHandle));
                };

const [token, userStr, biometricEnabled] = await Promise.all([
                    withTimeout(TokenStorage.getToken(), AUTH_CHECK_TIMEOUT_MS).catch(() => null),
                    withTimeout(AsyncStorage.getItem('user'), AUTH_CHECK_TIMEOUT_MS).catch(() => null),
                    withTimeout(AsyncStorage.getItem('biometricEnabled'), AUTH_CHECK_TIMEOUT_MS).catch(() => null),
                    withTimeout(get().checkBiometricAvailability(), AUTH_CHECK_TIMEOUT_MS).catch(() => undefined),
                ]);
                if (token && userStr) {
                    setTokenInMemory(token);
                    try {
                        const parsedUser = JSON.parse(userStr) as User;
                        set({
                            token,
                            user: parsedUser,
                            biometricoFacialEnrolled: Boolean(parsedUser.biometrico_facial),
                        });

await withTimeout(
                            get().loadOfflineSession(),
                            AUTH_CHECK_TIMEOUT_MS,
                        ).catch(() => null);
                    } catch {

                        setTokenInMemory(null);
                        set({ token: null, user: null });
                    }
                }

                set({ isBiometricEnabled: biometricEnabled === 'true' });
            } catch (e) {
                logger.error('Error in checkAuth', { error: e });
            } finally {
                set({ isLoading: false });
            }
        },

refreshUser: async () => {
            try {
                const res = (await authService.me()) as any;
                const servidor = res?.user ?? res?.data?.user ?? res?.data;
                const currentUser = get().user;

const parsed = serverUserSchema.safeParse(servidor);
                if (!res?.success || !parsed.success || !currentUser) {
                    if (res?.success && !parsed.success) {
                        logger.debug('authStore:refreshUser descartó /auth/me inválido');
                    }
                    return false;
                }
                const updatedUser = { ...currentUser, ...parsed.data } as User;
                await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
                set({ user: updatedUser });
                set({ biometricoFacialEnrolled: Boolean(updatedUser.biometrico_facial) });

                await get().startOfflineSession();
                return true;
            } catch (err) {
                logger.fetchError(err, { context: 'authStore:refreshUser' });
                return false;
            }
        },
        updateProfile: async (partialUser, options) => {
            const currentUser = get().user;
            if (!currentUser) return false;

            const keys = Object.keys(partialUser) as (keyof User)[];
            const hasChanges = keys.some(
                (key) => partialUser[key] !== currentUser[key]
            );
            if (!hasChanges) return true;

            const updatedUser = { ...currentUser, ...partialUser };
            await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
            set({ user: updatedUser });

            if (options?.localOnly) return true;

try {
                const res = await usersService.update({
                    id: currentUser.id,
                    ...partialUser,
                });
                return res?.success !== false;
            } catch (err) {
                logger.fetchError(err, { context: 'authStore:updateProfile' });
                return false;
            }
        }
    };
});
