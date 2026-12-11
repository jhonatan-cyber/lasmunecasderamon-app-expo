import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter, type Href } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AnimatedView } from '@/components/ui/AnimatedView';
import { useOutbox } from '@/hooks/useOutbox';
import { Colors } from '@/constants/theme';
import { FontSize, BorderRadius } from '@/constants/spacing';
import { useAccentColor } from '@/hooks/useAccentColor';

export interface OfflineStatusBannerProps {

    pendientesHref: Href;

    offlineLabel?: string;
}

export const OfflineStatusBanner: React.FC<OfflineStatusBannerProps> = ({
    pendientesHref,
    offlineLabel = 'Sin conexión · viendo datos guardados',
}) => {
    const router = useRouter();
    const { pendingCount, failedCount, isOffline, isFlushing } = useOutbox();
    const { isDark, accentText } = useAccentColor();

    if (!isOffline && pendingCount === 0) return null;

    const needsReview = failedCount > 0;

    const theme = Colors.light;
    const backgroundColor = isOffline ? theme.error : needsReview ? theme.warning : theme.info;

const bannerNeonGlow = isDark ? {
        shadowColor: backgroundColor,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 6,
    } : {};

    const message = isOffline
        ? pendingCount > 0
            ? `Sin conexión · ${pendingCount} operación(es) guardada(s)`
            : offlineLabel
        : isFlushing
          ? `Enviando ${pendingCount} operación(es)…`
          : needsReview
            ? `${failedCount} operación(es) necesitan revisión`
            : `${pendingCount} operación(es) sin enviar`;

    return (
        <AnimatedView
            from={{ opacity: 0, translateY: -20 }}
            animate={{ opacity: 1, translateY: 0 }}
            style={[styles.banner, { backgroundColor }, bannerNeonGlow]}
        >
            <Pressable
                onPress={() => router.push(pendientesHref)}
                style={styles.pressable}
                accessibilityRole="button"
                accessibilityLabel={`${message}. Ver pendientes`}
                accessibilityLiveRegion="polite"
            >
                <Ionicons
                    name={isOffline ? 'cloud-offline' : 'cloud-upload'}
                    size={20}
                    color={accentText}
                />
                <Text maxFontSizeMultiplier={1.5} style={[styles.text, { color: accentText }]}>{message}</Text>
                <View style={styles.action}>
                    <Text maxFontSizeMultiplier={1.5} style={[styles.actionText, { color: accentText }]}>Ver</Text>
                    <Ionicons name='chevron-forward' size={14} color={accentText} />
                </View>
            </Pressable>
        </AnimatedView>
    );
};

const styles = StyleSheet.create({
    banner: {
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: BorderRadius.card,
        elevation: 4,
        overflow: 'hidden',
    },
    pressable: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
        paddingVertical: 10,
        paddingHorizontal: 14,
        gap: 10,
    },
    text: { fontSize: FontSize.xs, fontWeight: '700', flexShrink: 1 },
    action: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    actionText: { fontSize: FontSize.xs, fontWeight: '800', textDecorationLine: 'underline' },
});
