import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAccentColor } from '@/hooks/useAccentColor';

export interface OfflineBlockedNoticeProps {
    message: string;
    accentColor?: string;
}

export const OfflineBlockedNotice: React.FC<OfflineBlockedNoticeProps> = ({
    message,
    accentColor,
} ) => {
    const { accentOnSurface } = useAccentColor();
    return (
    <View style={[styles.container, { backgroundColor: `${accentColor}14`, borderColor: `${accentColor}40` }]}>
        <Ionicons name='cloud-offline-outline' size={18} color={accentOnSurface} />
        <Text style={[styles.text, { color: accentOnSurface }]}>{message}</Text>
    </View>
);
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 12,
    },
    text: { flex: 1, fontSize: 12, fontWeight: '700', lineHeight: 17 },
});
