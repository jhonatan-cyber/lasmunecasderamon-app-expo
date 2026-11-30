import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import LoginForm from '@/components/auth/LoginForm';

vi.mock('expo-image', () => ({ Image: () => null }));
vi.mock('@expo/vector-icons/Ionicons', () => ({ default: () => null }));
vi.mock('@/hooks/useResponsiveMetrics', () => ({ useResponsiveMetrics: () => ({ isLandscape: false }) }));
vi.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
vi.mock('@/hooks/useAccentColor', () => ({
  useAccentColor: () => ({
    isDark: false,
    textPrimary: '#111111',
    textSecondary: '#444444',
    cardBg: '#FFFFFF',
    borderColor: '#CCCCCC',
    surfaceMuted: '#EEEEEE',
    accentText: '#FFFFFF',
    accentOnSurface: '#111111',
    accentBg: '#FDECEC',
  }),
}));
vi.mock('react-native', async () => {
  const ReactNativeTest = await import('react');
  const View = ({ children }: { children?: React.ReactNode }) =>
    ReactNativeTest.createElement('div', null, children);
  const Text = ({ children, accessibilityLabel }: { children?: React.ReactNode; accessibilityLabel?: string }) =>
    ReactNativeTest.createElement('span', accessibilityLabel ? { 'aria-label': accessibilityLabel } : null, children);
  const Pressable = ({
    children,
    disabled,
    accessibilityLabel,
    onPress,
  }: {
    children?: React.ReactNode;
    disabled?: boolean;
    accessibilityLabel?: string;
    onPress?: () => void;
  }) => ReactNativeTest.createElement('button', {
    disabled,
    'aria-label': accessibilityLabel,
    onClick: onPress,
  }, children);
  const TextInput = () => ReactNativeTest.createElement('input');

  return {
    ActivityIndicator: () => null,
    Animated: {
      Value: class { setValue = vi.fn(); },
      View,
      sequence: () => ({ start: vi.fn() }),
      timing: vi.fn(),
    },
    Dimensions: { get: () => ({ width: 375, height: 812 }) },
    Pressable,
    StyleSheet: { create: (styles: unknown) => styles },
    Text,
    TextInput,
    View,
  };
});

describe('LoginForm rate limit', () => {
  it('muestra la cuenta regresiva y bloquea los métodos de ingreso durante la espera', () => {
    const { container } = render(
      <LoginForm
        username="usuario"
        password="clave"
        showPassword={false}
        error="Demasiadas solicitudes"
        retryAfterSeconds={65}
        loading={false}
        isDark={false}
        accentColor="#000000"
        isBiometricEnabled={false}
        isBiometricSupported={false}
        rememberMe={false}
        passwordRef={{ current: null }}
        onUsernameChange={vi.fn()}
        onPasswordChange={vi.fn()}
        onTogglePasswordVisibility={vi.fn()}
        onLogin={vi.fn()}
        onQRPress={vi.fn()}
        onBiometricPress={vi.fn()}
        onForgotPassword={vi.fn()}
        onRememberMeChange={vi.fn()}
      />,
    );

    expect(screen.getByText('Podrás volver a intentarlo en 01:05.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ingresar, disponible en 01:05' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'Iniciar sesión con código QR' }).hasAttribute('disabled')).toBe(true);
    expect(container.textContent).toContain('Espera 01:05');
  });
});