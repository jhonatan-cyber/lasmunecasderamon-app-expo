import { authService } from '@/services';
import { httpDetailsOf } from '@/api/errors';
import { useAuthStore } from '@/store/authStore';
import { showToast } from '@/utils/toast-lazy';
import { getHomeRouteByRole } from '@/utils/userRole';
import { resetPasswordSchema } from '@lasmunecasderamon/validations';
import * as LocalAuthentication from 'expo-local-authentication';
import { useRouter } from 'expo-router';
import { useCallback,useEffect,useRef,useState } from 'react';
import { TextInput } from 'react-native';

const getRetryAfterSeconds = (retryAfter: string | null | undefined): number => {
    if (!retryAfter) return 0;

    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds));

    const retryAt = Date.parse(retryAfter);
    return Number.isNaN(retryAt)
        ? 0
        : Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
};

export interface AlertConfig {
    visible: boolean;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'danger';
    onConfirm?: () => void;
    showCancel?: boolean;
}

export default function useLogin() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [resetRun, setResetRun] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [retryAfterSeconds, setRetryAfterSeconds] = useState(0);
    const [loading, setLoading] = useState(false);
    const [isPrompting, setIsPrompting] = useState(false);
    const [showQRScanner, setShowQRScanner] = useState(false);
    const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);

    const passwordRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

    const login = useAuthStore((state) => state.login);
    const setTempAuthData = useAuthStore((state) => state.setTempAuthData);
    const isBiometricEnabled = useAuthStore((state) => state.isBiometricEnabled);
    const setBiometricEnabled = useAuthStore((state) => state.setBiometricEnabled);
    const saveCredentials = useAuthStore((state) => state.saveCredentials);
    const getCredentials = useAuthStore((state) => state.getCredentials);

    const router = useRouter();

    const [isBiometricSupported, setIsBiometricSupported] = useState(false);

    useEffect(() => {
        if (retryAfterSeconds <= 0) return;
        const timer = setTimeout(() => {
            setRetryAfterSeconds((seconds) => Math.max(0, seconds - 1));
        }, 1000);
        return () => clearTimeout(timer);
    }, [retryAfterSeconds]);

    const checkBiometrics = useCallback(async () => {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        setIsBiometricSupported(hasHardware && isEnrolled);
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void checkBiometrics();
        }, 0);
        return () => clearTimeout(timer);
    }, [checkBiometrics]);


    const [alertConfig, setAlertConfig] = useState<AlertConfig>({
        visible: false, title: '', message: '', type: 'info'
    });

    const showAlert = useCallback((
        title: string,
        message: string,
        type: 'info' | 'success' | 'warning' | 'danger' = 'info',
        onConfirm?: () => void,
        showCancel = false
    ) => {
        setAlertConfig({ visible: true, title, message, type, onConfirm, showCancel });
    }, []);

    const closeAlert = useCallback(() => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    }, []);

    const handleResetPassword = useCallback(async () => {
        const validation = resetPasswordSchema.safeParse({ run: resetRun });

        if (!validation.success) {
            showAlert(
                'Atención',
                validation.error.issues[0]?.message || 'Por favor, ingresa un RUT válido.',
                'warning'
            );
            return;
        }

        const { run } = validation.data;

        showAlert(
            'Restablecer contraseña',
            `¿Deseas restablecer la contraseña de la cuenta con RUT ${run}? Si tienes correo de recuperación configurado, recibirás una clave temporal por correo.`,
            'info',
            async () => {
                setLoading(true);
                try {
                    const res = await authService.resetPassword({ run });

                    if (res.success) {
                        setShowResetPasswordModal(false);
                        setResetRun('');
                        showAlert(
                            'Éxito',
                            'Si tienes correo de recuperación configurado, recibirás una clave temporal por correo. Si no, tu contraseña temporal será tu RUT registrado.',
                            'success'
                        );
                    } else {
                        throw new Error(res.message);
                    }
                } catch (err: any) {
                    showAlert('Error', err.message || 'No se pudo resetear la contraseña', 'danger');
                } finally {
                    setLoading(false);
                }
            },
            true
        );
    }, [resetRun, showAlert]);

    const performLogin = useCallback(async (u: string, p: string) => {
        if (retryAfterSeconds > 0) return;
        setError('');
        setLoading(true);

        try {
            const res = await login(u, p);
            if (res.requiereCodigo) {
                setTempAuthData({ username: u, password: p, userTmp: res.user });
                router.push('/(auth)/verify-code');
            } else if (res.forcePasswordChange) {
                showToast({
                    type: 'info',
                    text1: 'Cambio de contraseña obligatorio',
                    text2: 'Debés cambiar tu contraseña antes de continuar',
                });
                router.replace('/(auth)/change-password');
            } else {
                if (res.asistenciaRegistrada) {
                    showToast({
                        type: 'success',
                        text1: 'Asistencia Registrada',
                        text2: 'Tu asistencia ha sido registrada automáticamente',
                    });
                }
                // Navegar directamente a la ruta del rol para evitar la doble
                // redirección (router.replace('/') → index.tsx → Redirect) que
                // causa recarga visual en nativo.
                const homeRoute = getHomeRouteByRole(useAuthStore.getState().user) ?? '/(auth)/login';
                if (isBiometricSupported && !isBiometricEnabled) {
                    showAlert(
                        'Acceso Biométrico',
                        '¿Te gustaría habilitar el inicio de sesión con huella dactilar para la próxima vez?',
                        'info',
                        async () => {
                            await saveCredentials(u, p);
                            await setBiometricEnabled(true);
                            router.replace(homeRoute);
                        },
                        true
                    );
                } else {
                    if (isBiometricEnabled) {
                        await saveCredentials(u, p);
                    }
                    router.replace(homeRoute);
                }
            }
        } catch (err: any) {
            const details = httpDetailsOf(err);
            if (details?.status === 429) {
                setRetryAfterSeconds(getRetryAfterSeconds(details.retryAfter));
            }
            setError(err.message || 'Error al iniciar sesión');
        } finally {
            setLoading(false);
        }
    }, [
        isBiometricEnabled, isBiometricSupported, login, retryAfterSeconds, router,
        saveCredentials, setBiometricEnabled, setTempAuthData, showAlert,
    ]);

    const handleQRScan = useCallback(async (data: string) => {
        if (retryAfterSeconds > 0) return;
        setShowQRScanner(false);
        setLoading(true);
        setError('');

        try {
            const res = await login('', '', undefined, data);

            if (res.asistenciaRegistrada) {
                showToast({
                    type: 'success',
                    text1: '¡Bienvenido/a!',
                    text2: 'Tu asistencia ha sido registrada automáticamente',
                });
            }

            const homeRoute = getHomeRouteByRole(useAuthStore.getState().user) ?? '/(auth)/login';
            router.replace(homeRoute);
        } catch (err: any) {
            const details = httpDetailsOf(err);
            if (details?.status === 429) {
                setRetryAfterSeconds(getRetryAfterSeconds(details.retryAfter));
            }
            setError(err.message || 'Error al validar código QR');
        } finally {
            setLoading(false);
        }
    }, [login, retryAfterSeconds, router]);

    const handleBiometricLogin = useCallback(async () => {
        if (retryAfterSeconds > 0) return;
        if (!isBiometricEnabled || isPrompting) {
            if (!isBiometricEnabled) {
                showAlert(
                    'Atención',
                    'Debes iniciar sesión manualmente y habilitar la opción de huella dactilar primero.',
                    'warning'
                );
            }
            return;
        }

        setIsPrompting(true);
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Inicia sesión con tu huella dactilar',
                fallbackLabel: 'Usar contraseña',
                disableDeviceFallback: false,
                cancelLabel: 'Cancelar',
            });

            if (result.success) {
                const creds = await getCredentials();
                if (creds) {
                    setUsername(creds.username);
                    setPassword(creds.password);
                    await performLogin(creds.username, creds.password);
                } else {
                    showAlert(
                        'Error',
                        'No se encontraron credenciales guardadas. Inicia sesión manualmente.',
                        'danger'
                    );
                }
            }
        } finally {
            setIsPrompting(false);
        }
    }, [getCredentials, isBiometricEnabled, isPrompting, performLogin, retryAfterSeconds, showAlert]);

    const handleLogin = useCallback(async () => {
        if (retryAfterSeconds > 0) return;
        if (!username || !password) {
            setError('Por favor ingresa tu nick y contraseña');
            return;
        }
        await performLogin(username.trim(), password);
    }, [username, password, performLogin, retryAfterSeconds]);

    const onAlertConfirm = useCallback(() => {
        closeAlert();
        alertConfig.onConfirm?.();
    }, [closeAlert, alertConfig]);

    const closeResetPasswordModal = useCallback(() => {
        setShowResetPasswordModal(false);
        setResetRun('');
    }, []);

    return {
        username, setUsername,
        password, setPassword,
        resetRun, setResetRun,
        showPassword, setShowPassword,
        error, setError,
        retryAfterSeconds,
        loading, setLoading,
        isPrompting,
        showQRScanner, setShowQRScanner,
        showResetPasswordModal,
        passwordRef,
        isBiometricSupported,
        isBiometricEnabled,
        rememberMe, setRememberMe,
        alertConfig,
        closeAlert,
        onAlertConfirm,
        handleResetPassword,
        handleLogin,
        handleQRScan,
        handleBiometricLogin,
        showAlert,
        closeResetPasswordModal,
        setShowResetPasswordModal,
    };
}
