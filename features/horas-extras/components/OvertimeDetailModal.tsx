import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { AppModal as Modal } from '@/components/ui/AppModal';
import { BorderRadius } from '@/constants/spacing';
import { FontFamily } from '@/constants/fonts';
import { overtimeService } from '@/services';
import { OvertimeRecord } from '@/features/horas-extras/types/overtimeTypes';
import { useAccentColor } from '@/hooks/useAccentColor';
import { formatCurrency } from '@/utils/format';

const statusConfig: Record<number, { label: string; color: string; bg: string }> = {
    0: { label: 'Pagado', color: '#10B981', bg: 'rgba(16,185,129,0.15)' },
    1: { label: 'Pendiente', color: '#F59E0B', bg: 'rgba(245,158,11,0.15)' },
};

type DetailTab = 'por-pagar' | 'pagado';

interface OvertimeDetailModalProps {
    visible: boolean;
    userId: string | null;
    userName: string;
    onClose: () => void;
}

export function OvertimeDetailModal({ visible, userId, userName, onClose }: OvertimeDetailModalProps) {
    const { accentColor, accentOnSurface, accentText, cardBg, borderColor, textPrimary, textSecondary, surfaceMuted } =
        useAccentColor();
    const [activeTab, setActiveTab] = useState<DetailTab>('por-pagar');

    const { data, isFetching } = useQuery({
        queryKey: ['overtime', 'user', userId],
        enabled: visible && !!userId,
        queryFn: async () => {
            const res = await overtimeService.byUser<OvertimeRecord[]>(userId as string);
            if (!res.success || !Array.isArray(res.data)) {
                throw new Error(res.message || 'No se pudieron cargar los registros');
            }
            return res.data;
        },
    });

    const details = data ?? [];
    const loading = isFetching;

    const handleClose = () => {
        setActiveTab('por-pagar');
        onClose();
    };

    const totalHoras = details.reduce((acc, d) => acc + Number(d.hora || 0), 0);
    const totalMonto = details.reduce((acc, d) => acc + Number(d.total || 0), 0);
    const montoPorPagar = details
        .filter(d => Number(d.estado) === 1)
        .reduce((acc, d) => acc + Number(d.total || 0), 0);

    const porPagar = details.filter(d => Number(d.estado) === 1);
    const pagado = details.filter(d => Number(d.estado) === 0);
    const items = activeTab === 'por-pagar' ? porPagar : pagado;

    const renderTabs = () => (
        <View style={styles.tabsRow}>
            <Pressable
                onPress={() => setActiveTab('por-pagar')}
                accessibilityRole="button"
                accessibilityState={{ selected: activeTab === 'por-pagar' }}
                style={[
                    styles.tab,
                    {
                        backgroundColor: activeTab === 'por-pagar' ? '#F59E0B' : surfaceMuted,
                        borderColor: activeTab === 'por-pagar' ? '#F59E0B' : borderColor,
                    },
                ]}
            >
                <Text style={[styles.tabText, { color: activeTab === 'por-pagar' ? '#FFFFFF' : textSecondary }]}>
                    Por Pagar
                </Text>
            </Pressable>
            <Pressable
                onPress={() => setActiveTab('pagado')}
                accessibilityRole="button"
                accessibilityState={{ selected: activeTab === 'pagado' }}
                style={[
                    styles.tab,
                    {
                        backgroundColor: activeTab === 'pagado' ? '#10B981' : surfaceMuted,
                        borderColor: activeTab === 'pagado' ? '#10B981' : borderColor,
                    },
                ]}
            >
                <Text style={[styles.tabText, { color: activeTab === 'pagado' ? '#FFFFFF' : textSecondary }]}>
                    Pagado
                </Text>
            </Pressable>
        </View>
    );

    const renderList = () => {
        if (loading) {
            return (
                <View style={styles.centered}>
                    <ActivityIndicator color={accentOnSurface} />
                    <Text style={[styles.centeredText, { color: textSecondary }]}>Cargando registros…</Text>
                </View>
            );
        }
        if (items.length === 0) {
            return (
                <View style={[styles.emptyBox, { backgroundColor: surfaceMuted }]}>
                    <Ionicons name="file-tray-outline" size={32} color={textSecondary} />
                    <Text style={[styles.centeredText, { color: textSecondary }]}>No se encontraron registros</Text>
                </View>
            );
        }
        return (
            <View style={styles.list}>
                {items.map((detail, index) => {
                    const status = statusConfig[Number(detail.estado)] || statusConfig[1];
                    const fecha = new Date(detail.fecha_crea);
                    return (
                        <View
                            key={`${detail.id_hora_extra}-${index}`}
                            style={[styles.recordCard, { backgroundColor: cardBg, borderColor }]}
                        >
                            <View style={styles.recordHeader}>
                                <View style={styles.recordDateRow}>
                                    <Ionicons name="calendar-outline" size={14} color={textSecondary} />
                                    <View>
                                        <Text style={[styles.recordDate, { color: textPrimary }]}>
                                            {fecha.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </Text>
                                        <Text style={[styles.recordTime, { color: textSecondary }]}>
                                            {fecha.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                                        </Text>
                                    </View>
                                </View>
                                <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                                    <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                                </View>
                            </View>

                            <View style={styles.recordGrid}>
                                <View style={styles.recordField}>
                                    <Text style={[styles.recordLabel, { color: textSecondary }]}>Horas</Text>
                                    <View style={styles.recordValueRow}>
                                        <Ionicons name="time-outline" size={14} color="#3B82F6" />
                                        <Text style={[styles.recordValue, { color: textPrimary }]}>
                                            {detail.hora.toFixed(1)} hrs
                                        </Text>
                                    </View>
                                </View>
                                <View style={styles.recordField}>
                                    <Text style={[styles.recordLabel, { color: textSecondary }]}>Valor hora</Text>
                                    <View style={styles.recordValueRow}>
                                        <Ionicons name="cash-outline" size={14} color={textSecondary} />
                                        <Text style={[styles.recordValue, { color: textPrimary }]}>
                                            {formatCurrency(detail.monto)}
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            <View style={[styles.recordTotalRow, { borderTopColor: borderColor }]}>
                                <Text style={[styles.recordLabel, { color: textSecondary }]}>Total</Text>
                                <Text style={[styles.recordTotal, { color: accentOnSurface }]}>
                                    {formatCurrency(detail.total)}
                                </Text>
                            </View>
                        </View>
                    );
                })}
            </View>
        );
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
            <View style={styles.overlay}>
                <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel="Cerrar detalle de horas extras"
                />
                <View style={[styles.container, { backgroundColor: cardBg }]}>
                    <View style={[styles.header, { borderBottomColor: borderColor }]}>
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.title, { color: textPrimary }]}>Detalle de Horas Extras</Text>
                            <Text style={[styles.subtitle, { color: textSecondary }]} numberOfLines={1}>
                                {userName}
                            </Text>
                        </View>
                        <Pressable
                            onPress={handleClose}
                            style={[styles.closeBtn, { backgroundColor: surfaceMuted }]}
                            accessibilityRole="button"
                            accessibilityLabel="Cerrar detalle de horas extras"
                        >
                            <Ionicons name="close" size={20} color={textPrimary} />
                        </Pressable>
                    </View>

                    <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
                        <View style={[styles.summaryCard, { backgroundColor: surfaceMuted, borderColor }]}>
                            <View style={styles.summaryRow}>
                                <Text style={[styles.summaryLabel, { color: textSecondary }]}>Total Horas</Text>
                                <Text style={[styles.summaryValue, { color: textPrimary }]}>
                                    {totalHoras.toFixed(1)} hrs
                                </Text>
                            </View>
                            <View style={styles.summaryRow}>
                                <Text style={[styles.summaryLabel, { color: textSecondary }]}>Total Acumulado</Text>
                                <Text style={[styles.summaryValue, { color: textPrimary }]}>
                                    {formatCurrency(totalMonto)}
                                </Text>
                            </View>
                            <View style={styles.summaryRow}>
                                <Text style={[styles.summaryLabel, { color: textSecondary }]}>Monto por cobrar</Text>
                                <Text style={[styles.summaryValue, { color: '#F59E0B' }]}>
                                    {formatCurrency(montoPorPagar)}
                                </Text>
                            </View>
                        </View>

                        {renderTabs()}
                        {renderList()}
                    </ScrollView>

                    <View style={[styles.footer, { borderTopColor: borderColor }]}>
                        <Pressable
                            onPress={handleClose}
                            style={[styles.footerBtn, { backgroundColor: accentColor }]}
                            accessibilityRole="button"
                            accessibilityLabel="Cerrar"
                        >
                            <Text style={[styles.footerBtnText, { color: accentText }]}>Cerrar</Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    container: {
        borderTopLeftRadius: BorderRadius.card,
        borderTopRightRadius: BorderRadius.card,
        maxHeight: '88%',
        minHeight: '45%',
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    title: { fontSize: 17, fontFamily: FontFamily.black },
    subtitle: { fontSize: 12, fontFamily: FontFamily.medium, marginTop: 1 },
    closeBtn: {
        width: 34,
        height: 34,
        borderRadius: BorderRadius.full,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollBody: { padding: 20, paddingBottom: 30 },
    summaryCard: {
        borderRadius: BorderRadius.card,
        borderWidth: 1,
        padding: 16,
        gap: 12,
    },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    summaryLabel: { fontSize: 13, fontFamily: FontFamily.medium },
    summaryValue: { fontSize: 16, fontFamily: FontFamily.black },
    tabsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 10,
        marginTop: 20,
        marginBottom: 14,
    },
    tab: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        minWidth: 110,
        alignItems: 'center',
    },
    tabText: { fontSize: 13, fontFamily: FontFamily.bold },
    centered: { alignItems: 'center', paddingVertical: 36, gap: 10 },
    centeredText: { fontSize: 13, fontFamily: FontFamily.medium, marginTop: 8, textAlign: 'center' },
    emptyBox: {
        borderRadius: BorderRadius.card,
        paddingVertical: 36,
        alignItems: 'center',
        gap: 4,
    },
    list: { gap: 12 },
    recordCard: {
        borderRadius: BorderRadius.card,
        borderWidth: 1,
        padding: 14,
        gap: 12,
    },
    recordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    recordDateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    recordDate: { fontSize: 13, fontFamily: FontFamily.bold },
    recordTime: { fontSize: 11, fontFamily: FontFamily.medium },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: BorderRadius.full,
    },
    statusText: { fontSize: 10, fontFamily: FontFamily.extrabold, textTransform: 'uppercase' },
    recordGrid: { flexDirection: 'row', gap: 12 },
    recordField: { flex: 1, gap: 4 },
    recordLabel: { fontSize: 10, fontFamily: FontFamily.bold, textTransform: 'uppercase', letterSpacing: 0.3 },
    recordValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    recordValue: { fontSize: 14, fontFamily: FontFamily.bold },
    recordTotalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        paddingTop: 10,
    },
    recordTotal: { fontSize: 16, fontFamily: FontFamily.black },
    footer: { borderTopWidth: 1, padding: 16 },
    footerBtn: {
        height: 48,
        borderRadius: BorderRadius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
    footerBtnText: { fontSize: 14, fontFamily: FontFamily.black },
});
