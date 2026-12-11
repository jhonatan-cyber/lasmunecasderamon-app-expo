import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BASE_URL } from '@/api/base-url';
import { AnimatedView } from '@/components/ui/AnimatedView';
import type { OvertimeUserRow } from '@/features/horas-extras/types/overtimeTable';
import { useAccentColor } from '@/hooks/useAccentColor';
import { formatCurrency } from '@/utils/format';
import { BorderRadius } from '@/constants/spacing';
import { FontFamily } from '@/constants/fonts';

const statusConfig: Record<number, { label: string; color: string; bg: string }> = {
    0: { label: 'Pagado', color: '#10B981', bg: 'rgba(16,185,129,0.15)' },
    1: { label: 'Por pagar', color: '#F59E0B', bg: 'rgba(245,158,11,0.15)' },
};

function getInitials(name: string) {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
}

interface OvertimeCardProps {
    item: OvertimeUserRow;
    index: number;
    onPress: (item: OvertimeUserRow) => void;
}

export const OvertimeCard = React.memo(function OvertimeCard({
    item,
    index,
    onPress,
}: OvertimeCardProps) {
    const { accentColor, accentOnSurface, accentText, cardBg, borderColor, textPrimary, textSecondary, surfaceMuted } =
        useAccentColor();
    const status = statusConfig[Number(item.estado)] || statusConfig[1];
    const fecha = new Date(item.fecha_crea);
    const fotoUri =
        item.usuario_foto && item.usuario_foto !== 'default.png'
            ? `${BASE_URL}/img/users/${item.usuario_foto}`
            : null;

    return (
        <AnimatedView
            from={{ opacity: 0, translateX: -10 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ delay: Math.min(index, 8) * 30 }}
        >
            <Pressable
                onPress={() => onPress(item)}
                accessibilityRole="button"
                accessibilityLabel={`Ver detalle de horas extras de ${item.usuario}`}
                style={[styles.card, { backgroundColor: cardBg, borderColor }]}
            >
                <View style={styles.empHeader}>
                    {fotoUri ? (
                        <Image
                            source={{ uri: fotoUri }}
                            style={styles.avatar}
                            contentFit="cover"
                            transition={150}
                            accessibilityLabel={`Foto de ${item.usuario}`}
                        />
                    ) : (
                        <View style={[styles.avatar, { backgroundColor: accentColor + '20' }]}>
                            <Text style={[styles.avatarText, { color: accentOnSurface }]}>
                                {getInitials(item.usuario)}
                            </Text>
                        </View>
                    )}
                    <View style={styles.empInfo}>
                        <Text style={[styles.empName, { color: textPrimary }]} numberOfLines={1}>
                            {item.usuario}
                        </Text>
                        <View style={styles.dateRow}>
                            <Ionicons name="calendar-outline" size={11} color={textSecondary} />
                            <Text style={[styles.dateText, { color: textSecondary }]}>
                                {fecha.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })}
                                {' · '}
                                {fecha.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                            </Text>
                        </View>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                        <View style={[styles.statusDot, { backgroundColor: status.color }]} />
                        <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                    </View>
                </View>

                <View style={[styles.divider, { backgroundColor: borderColor }]} />

                <View style={styles.amountRow}>
                    <View style={styles.amountItem}>
                        <Ionicons name="time-outline" size={14} color="#3B82F6" />
                        <View>
                            <Text style={[styles.amountLabel, { color: textSecondary }]}>Horas</Text>
                            <Text style={[styles.amountValue, { color: textPrimary }]}>
                                {item.hora.toFixed(1)} hrs
                            </Text>
                        </View>
                    </View>
                    <View style={[styles.amountItem, styles.amountItemEnd]}>
                        <View style={styles.amountRight}>
                            <Text style={[styles.amountLabel, { color: textSecondary }]}>Total a pagar</Text>
                            <Text style={[styles.amountValueTotal, { color: accentOnSurface }]}>
                                {formatCurrency(item.total)}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={[styles.detailBtn, { backgroundColor: surfaceMuted, borderColor }]}>
                    <Ionicons name="eye-outline" size={14} color={accentText} />
                    <Text style={[styles.detailBtnText, { color: textPrimary }]}>Ver detalle</Text>
                </View>
            </Pressable>
        </AnimatedView>
    );
});
OvertimeCard.displayName = 'OvertimeCard';

const styles = StyleSheet.create({
    card: {
        borderRadius: BorderRadius.card,
        overflow: 'hidden',
        borderWidth: 1,
        padding: 14,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
        elevation: 2,
    },
    empHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    avatar: {
        width: 38,
        height: 38,
        borderRadius: BorderRadius.full,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 12,
        fontFamily: FontFamily.black,
    },
    empInfo: { flex: 1 },
    empName: {
        fontSize: 14,
        fontFamily: FontFamily.extrabold,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 2,
    },
    dateText: {
        fontSize: 11,
        fontFamily: FontFamily.medium,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: BorderRadius.full,
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: BorderRadius.full,
    },
    statusText: {
        fontSize: 10,
        fontFamily: FontFamily.extrabold,
        textTransform: 'uppercase',
    },
    divider: {
        height: 1,
        marginBottom: 10,
    },
    amountRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    amountItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
    },
    amountItemEnd: {
        justifyContent: 'flex-end',
    },
    amountRight: { alignItems: 'flex-end' },
    amountLabel: {
        fontSize: 9,
        fontFamily: FontFamily.bold,
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },
    amountValue: {
        fontSize: 14,
        fontFamily: FontFamily.bold,
    },
    amountValueTotal: {
        fontSize: 16,
        fontFamily: FontFamily.black,
    },
    detailBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginTop: 12,
        paddingVertical: 10,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
    },
    detailBtnText: {
        fontSize: 12,
        fontFamily: FontFamily.bold,
        textTransform: 'uppercase',
        letterSpacing: 0.4,
    },
});
