import { useMemo } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/store/authStore';
import { DEFAULT_ACCENT_COLOR, normalizeAccentColor, useThemeStore } from '@/store/themeStore';
import { neonGlow } from '@/utils/color';
import { resolveThemePalette } from '@/utils/themePalette';

export function useAccentColor() {
    const isDark = (useColorScheme() ?? 'dark') === 'dark';
    const user = useAuthStore(state => state.user);
    const userId = user?.id;

const storedAccent = useThemeStore(state => {
        const raw = userId === undefined || userId === null
            ? DEFAULT_ACCENT_COLOR
            : state.userColors[String(userId)] || DEFAULT_ACCENT_COLOR;
        return normalizeAccentColor(raw);
    });

    const palette = useMemo(
        () => resolveThemePalette(storedAccent, isDark),
        [storedAccent, isDark],
    );
    const { primaryColor } = palette;

    const accentColor = primaryColor;

const gradientColors = useMemo(
        () => [accentColor, accentColor, accentColor],
        [accentColor],
    );

const gradientControlBg = palette.isLightPrimary ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.18)';
    const gradientControlBorder = palette.isLightPrimary ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.22)';
    const gradientActiveBg = palette.isLightPrimary ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.30)';

const accentGlow = useMemo(
        () => neonGlow(palette.glowColor, isDark ? 'strong' : 'soft'),
        [palette.glowColor, isDark],
    );

    return {
        ...palette,
        accentColor,
        accentRoleColor: palette.accentColor,
        accentRoleText: palette.accentText,
        accentRoleTextMuted: palette.accentTextMuted,
        accentText: palette.primaryText,
        accentTextMuted: palette.primaryTextMuted,
        isLightAccent: palette.isLightPrimary,

        gradientColors,

        gradientText: palette.primaryText,
        gradientTextMuted: palette.primaryTextMuted,
        gradientControlBg,
        gradientControlBorder,
        gradientActiveBg,

        accentGlow,
    };
}
