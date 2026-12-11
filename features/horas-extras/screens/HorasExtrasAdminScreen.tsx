import Ionicons from '@expo/vector-icons/Ionicons';
import { contentColumn, tabBarBottomPadding } from '@/constants/layout';
import { BorderRadius } from '@/constants/spacing';
import { FontFamily } from '@/constants/fonts';
import { formatCurrency } from '@/utils/format';
import {
    FlatList,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { AppModal as Modal } from '@/components/ui/AppModal';
import { ErrorState } from '@/components/ui/ErrorState';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useStableCallback } from '@/hooks/useStableCallback';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usersService } from '@/services';
import { PremiumHeader } from '@/components/ui/PremiumHeader';
import { PremiumFAB } from '@/components/ui/PremiumFAB';
import { FilterTabs } from '@/components/ui/FilterTabs';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { useAccentColor } from '@/hooks/useAccentColor';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useCajaAbierta } from '@/hooks/useCajaAbierta';
import { showToast } from '@/utils/toast-lazy';
import { overtimeService } from '@/services/overtime';
import type { OvertimeRecord } from '@/features/horas-extras/types/overtimeTypes';
import { useOvertimeAdminTable } from '@/features/horas-extras/hooks/useOvertimeAdminTable';
import type { OvertimeUserRow } from '@/features/horas-extras/types/overtimeTable';

import {
    OvertimeStatsCards,
    OvertimeCard,
    OvertimeDetailModal,
    OvertimeFilters,
} from '@/features/horas-extras/components';

export default function HorasExtrasScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const esAdmin = useIsAdmin();
    const { bloqueado, loading: cajaLoading } = useCajaAbierta();
    const queryClient = useQueryClient();
    const { accentColor, isDark, bg, cardBg, surfaceMuted, textPrimary, textSecondary, borderColor, accentOnSurface, accentText } = useAccentColor();
    const [data, setData] = useState<OvertimeRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [selectedUser, setSelectedUser] = useState<{ id: string; name: string } | null>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const dataRef = useRef<string>('');

    const table = useOvertimeAdminTable({ overtime: data });

    const [createVisible, setCreateVisible] = useState(false);
    const [employeesList, setEmployeesList] = useState<{ id: string; name: string; lastName: string; nick?: string }[]>([]);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState<{ id: string; name: string; lastName: string } | null>(null);
    const [horasInput, setHorasInput] = useState('');
    const [montoInput, setMontoInput] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const fetchData = useCallback(async (isManual = false) => {
        try {
            setError('');
            const res = await overtimeService.list<OvertimeRecord[]>();
            if (res.success) {

const rows: OvertimeRecord[] = (res.data || []).map((raw) => {
                    const record = raw as OvertimeRecord & { id_usuario?: number | string };
                    return {
                        ...record,
                        usuario_id: String(record.usuario_id ?? record.id_usuario ?? ''),
                    };
                });
                dataRef.current = JSON.stringify(rows);
                setData(rows);
            } else {
                setError(res.message || 'Error al cargar horas extras');
            }
        } catch (err: any) {
            setError(err.message || 'Error de conexión');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => { fetchData(); }, [fetchData])
    );

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchData(true);
    }, [fetchData]);

    const handleCardPress = useCallback((item: OvertimeUserRow) => {
        setSelectedUser({ id: String(item.usuario_id), name: item.usuario });
        setModalVisible(true);
    }, []);

    const openCreate = useCallback(async () => {
        if (bloqueado) {
            showToast({ type: 'error', text1: 'Caja cerrada', text2: 'Abre una caja para registrar horas extras' });
            return;
        }
        setSelectedEmployee(null);
        setEmployeeSearch('');
        setHorasInput('');
        setMontoInput('');
        setCreateVisible(true);
        if (employeesList.length > 0) return;
        try {
            setEmployeesLoading(true);
            const res = await usersService.list<any[]>('status=active');
            if (res.success && Array.isArray(res.data)) {

                const rolesPermitidos = ['cajero', 'garzon', 'barman'];
                setEmployeesList(
                    res.data
                        .map((u: any) => ({
                            id: String(u.id ?? u.id_usuario ?? ''),
                            name: u.name ?? u.nombre ?? '',
                            lastName: u.lastName ?? u.apellido ?? '',
                            nick: u.nick ?? '',
                            role: u.role ?? u.rol ?? '',
                        }))
                        .filter((u) => u.id && rolesPermitidos.includes(String(u.role).trim().toLowerCase()))
                );
            }
        } catch (err: any) {
            showToast({ type: 'error', text1: 'Error', text2: err?.message || 'No se pudo cargar el personal' });
        } finally {
            setEmployeesLoading(false);
        }
    }, [employeesList.length, bloqueado]);

    const handleCreate = useCallback(async () => {
        if (bloqueado) {
            showToast({ type: 'error', text1: 'Caja cerrada', text2: 'Abre una caja para registrar horas extras' });
            return;
        }
        if (!selectedEmployee) {
            showToast({ type: 'error', text1: 'Falta el trabajador', text2: 'Selecciona a quién corresponde la hora extra' });
            return;
        }
        const horas = Number(horasInput.replace(/\D/g, ''));
        const monto = Number(montoInput.replace(/\D/g, ''));
        if (!horas || horas <= 0) {
            showToast({ type: 'error', text1: 'Horas inválidas', text2: 'Ingresa una cantidad de horas mayor a 0' });
            return;
        }
        if (!monto || monto <= 0) {
            showToast({ type: 'error', text1: 'Monto inválido', text2: 'Ingresa una tarifa por hora mayor a 0' });
            return;
        }
        try {
            setSubmitting(true);
            const res = await overtimeService.create({
                usuario_id: selectedEmployee.id,
                hora: horas,
                monto,
                device_date: new Date().toISOString(),
            });
            if (!res.success) throw new Error(res.message || 'No se pudo registrar la hora extra');
            showToast({ type: 'success', text1: 'Hora extra registrada', text2: `${horas} h para ${selectedEmployee.name}` });
            setCreateVisible(false);

            queryClient.invalidateQueries({ queryKey: ['overtime'] });
            await fetchData();
        } catch (err: any) {
            showToast({ type: 'error', text1: 'Error', text2: err?.message || 'No se pudo registrar' });
        } finally {
            setSubmitting(false);
        }
    }, [selectedEmployee, horasInput, montoInput, fetchData, bloqueado, queryClient]);

    const empleadosCount = useMemo(
        () => new Set(data.map(h => h.usuario_id)).size,
        [data]
    );

    const filteredEmployeesList = useMemo(() => {
        const term = employeeSearch.trim().toLowerCase();
        if (!term) return employeesList;
        return employeesList.filter(emp =>
            `${emp.name} ${emp.lastName} ${emp.nick || ''}`.toLowerCase().includes(term)
        );
    }, [employeesList, employeeSearch]);

    const renderItem = useStableCallback(({ item, index }: { item: OvertimeUserRow; index: number }) => (
        <OvertimeCard item={item} index={index} onPress={handleCardPress} />
    ));

    const renderPager = () => {
        if (table.totalPages <= 1) return null;
        return (
            <View style={styles.pager}>
                <Pressable
                    onPress={() => table.setPage(table.page - 1)}
                    disabled={table.page <= 1}
                    accessibilityRole="button"
                    accessibilityLabel="Página anterior"
                    style={[styles.pagerBtn, { borderColor, opacity: table.page <= 1 ? 0.4 : 1 }]}
                >
                    <Ionicons name="chevron-back" size={18} color={textPrimary} />
                </Pressable>
                <Text style={[styles.pagerText, { color: textSecondary }]}>
                    Página {table.page} de {table.totalPages}
                </Text>
                <Pressable
                    onPress={() => table.setPage(table.page + 1)}
                    disabled={table.page >= table.totalPages}
                    accessibilityRole="button"
                    accessibilityLabel="Página siguiente"
                    style={[styles.pagerBtn, { borderColor, opacity: table.page >= table.totalPages ? 0.4 : 1 }]}
                >
                    <Ionicons name="chevron-forward" size={18} color={textPrimary} />
                </Pressable>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: bg }]}>
                <Stack.Screen options={{ headerShown: false }} />
                <PremiumHeader title="Horas Extras" subtitle="Registro del personal" />
                <View style={{ padding: 16, gap: 12 }}>
                    <SkeletonLoader width="100%" height={100} borderRadius={20} />
                    <SkeletonLoader width="100%" height={140} borderRadius={18} />
                    <SkeletonLoader width="100%" height={140} borderRadius={18} />
                </View>
            </View>
        );
    }

    const registrarDeshabilitado = bloqueado || cajaLoading;

    const fabBottom = Math.max(insets.bottom, 16) + 16;
    const listBottomPadding = fabBottom + 56 + 16;

    return (
        <View style={[styles.container, { backgroundColor: bg }]}>
            <Stack.Screen options={{ headerShown: false }} />
            <PremiumHeader
                title="Horas Extras"
                subtitle={`${data.length} registros · ${empleadosCount} empleados`}
                onBack={() => router.back()}
            />

            {bloqueado && !cajaLoading && (
                <View style={[styles.cajaAviso, { borderColor: '#FCD34D', backgroundColor: isDark ? 'rgba(120,80,0,0.2)' : '#FFFBEB' }]}>
                    <Ionicons name="alert-circle" size={20} color="#D97706" />
                    <Text style={[styles.cajaAvisoText, { color: isDark ? '#FCD34D' : '#92400E' }]}>
                        Debes tener una caja abierta para registrar nuevas horas extras.
                    </Text>
                </View>
            )}

            <OvertimeStatsCards overtime={data} />

            <OvertimeFilters
                searchTerm={table.searchTerm}
                setSearchTerm={table.setSearchTerm}
                sortBy={table.sortBy}
                setSortBy={table.setSortBy}
                sortOrder={table.sortOrder}
                setSortOrder={table.setSortOrder}
                pageSize={table.pageSize}
                setPageSize={table.setPageSize}
                onClear={table.handleClearFilters}
            />

            <FilterTabs
                tabs={[
                    { key: 'all', label: 'Todas' },
                    { key: 'por_cobrar', label: 'Por pagar' },
                    { key: 'cobrado', label: 'Pagado' },
                ]}
                activeKey={table.statusFilter}
                onTabPress={table.setStatusFilter}
                accentColor={accentColor}
                cardBg={cardBg}
                textSecondary={textSecondary}
                borderColor={borderColor}
            />

            {error ? (
                <ErrorState
                    title="No se pudieron cargar las horas extras"
                    message={error}
                    onRetry={() => fetchData()}
                />
            ) : (
                <FlatList
                    data={table.paginatedData}
                    keyExtractor={item => String(item.usuario_id)}
                    renderItem={renderItem}
                    contentContainerStyle={[styles.listContent, { paddingBottom: listBottomPadding }]}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accentColor} />
                    }
                    ListFooterComponent={renderPager}
                    ListEmptyComponent={
                        <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
                            <Ionicons name="moon-outline" size={48} color={textSecondary} />
                            <Text style={[styles.emptyText, { color: textSecondary }]}>No hay horas extras registradas</Text>
                        </View>
                    }
                />
            )}

            {esAdmin && (
                <PremiumFAB
                    icon="add"
                    accessibilityLabel="Registrar hora extra"
                    onPress={openCreate}
                    disabled={registrarDeshabilitado}
                    visible={!createVisible && !modalVisible}
                />
            )}

            <OvertimeDetailModal
                visible={modalVisible}
                userId={selectedUser?.id ?? null}
                userName={selectedUser?.name ?? ''}
                onClose={() => setModalVisible(false)}
            />

            <Modal
                avoidKeyboard={false}
                visible={createVisible}
                transparent
                animationType="slide"
                onRequestClose={() => { if (!submitting) setCreateVisible(false); }}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.modalOverlay}
                >
                    <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.modalHeader}>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.modalTitle, { color: textPrimary }]}>Registrar hora extra</Text>
                                <Text style={[styles.modalSubtitle, { color: textSecondary }]}>
                                    Total = horas × tarifa
                                </Text>
                            </View>
                            <Pressable onPress={() => !submitting && setCreateVisible(false)} hitSlop={10}
                                accessibilityRole="button" accessibilityLabel="Cerrar formulario de hora extra"
                            >
                                <Ionicons name="close" size={22} color={textSecondary} />
                            </Pressable>
                        </View>

                        <Text style={[styles.fieldLabel, { color: textSecondary }]}>Trabajador</Text>
                        {selectedEmployee ? (
                            <Pressable
                                style={[styles.selectedEmployee, { borderColor: accentColor, backgroundColor: `${accentColor}14` }]}
                                onPress={() => setSelectedEmployee(null)}
                                accessibilityRole="button" accessibilityLabel="Deseleccionar trabajador"
                            >
                                <Ionicons name="person-circle-outline" size={20} color={accentOnSurface} />
                                <Text style={[styles.selectedEmployeeText, { color: textPrimary }]} numberOfLines={1}>
                                    {selectedEmployee.name} {selectedEmployee.lastName}
                                </Text>
                                <Ionicons name="close-circle" size={18} color={textSecondary} />
                            </Pressable>
                        ) : (
                            <>
                                <TextInput
                                    style={[styles.input, { color: textPrimary, borderColor, backgroundColor: surfaceMuted }]}
                                    placeholder="Buscar trabajador…"
                                    placeholderTextColor={textSecondary}
                                    value={employeeSearch}
                                    onChangeText={setEmployeeSearch}
                                />
                                <View style={[styles.employeeList, { borderColor }]}>
                                    {employeesLoading ? (
                                        <ActivityIndicator style={{ paddingVertical: 20 }} color={accentOnSurface} />
                                    ) : filteredEmployeesList.length === 0 ? (
                                        <Text style={[styles.emptyEmployees, { color: textSecondary }]}>Sin trabajadores</Text>
                                    ) : (
                                        <FlatList
                                            style={{ maxHeight: 180 }}
                                            data={filteredEmployeesList}
                                            keyExtractor={(emp) => String(emp.id)}
                                            keyboardShouldPersistTaps="handled"
                                            nestedScrollEnabled
                                            initialNumToRender={8}
                                            windowSize={5}
                                            renderItem={({ item: emp }) => (
                                                <Pressable
                                                    style={[styles.employeeRow, { borderBottomColor: borderColor }]}
                                                    onPress={() => setSelectedEmployee({ id: emp.id, name: emp.name, lastName: emp.lastName })}
                                                    accessibilityRole="button"
                                                    accessibilityLabel={`Seleccionar ${emp.name} ${emp.lastName}`}
                                                >
                                                    <Text style={[styles.employeeName, { color: textPrimary }]} numberOfLines={1}>
                                                        {emp.name} {emp.lastName}
                                                    </Text>
                                                    {emp.nick ? (
                                                        <Text style={[styles.employeeNick, { color: textSecondary }]} numberOfLines={1}>
                                                            {emp.nick}
                                                        </Text>
                                                    ) : null}
                                                </Pressable>
                                            )}
                                        />
                                    )}
                                </View>
                            </>
                        )}

                        <View style={styles.fieldRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.fieldLabel, { color: textSecondary }]}>Horas</Text>
                                <TextInput
                                    style={[styles.input, { color: textPrimary, borderColor, backgroundColor: surfaceMuted }]}
                                    placeholder="0"
                                    placeholderTextColor={textSecondary}
                                    keyboardType="number-pad"
                                    value={horasInput}
                                    onChangeText={(text) => setHorasInput(text.replace(/\D/g, ''))}
                                />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.fieldLabel, { color: textSecondary }]}>Tarifa por hora</Text>
                                <TextInput
                                    style={[styles.input, { color: textPrimary, borderColor, backgroundColor: surfaceMuted }]}
                                    placeholder="0"
                                    placeholderTextColor={textSecondary}
                                    keyboardType="number-pad"
                                    value={montoInput}
                                    onChangeText={(text) => {
                                        const clean = text.replace(/\D/g, '');
                                        setMontoInput(clean ? Number(clean).toLocaleString('es-CL') : '');
                                    }}
                                />
                            </View>
                        </View>

                        <View style={[styles.totalPreview, { borderTopColor: borderColor }]}>
                            <Text style={[styles.totalPreviewLabel, { color: textSecondary }]}>TOTAL</Text>
                            <Text style={[styles.totalPreviewValue, { color: accentOnSurface }]}>
                                {formatCurrency((Number(horasInput) || 0) * (Number(montoInput.replace(/\D/g, '')) || 0))}
                            </Text>
                        </View>

                        <View style={styles.modalActions}>
                            <Pressable
                                style={[styles.modalBtn, { borderColor, backgroundColor: 'transparent' }]}
                                onPress={() => !submitting && setCreateVisible(false)}
                                disabled={submitting}
                                accessibilityRole="button" accessibilityLabel="Cancelar registro de hora extra"
                                accessibilityState={{ disabled: submitting }}
                            >
                                <Text style={[styles.modalBtnText, { color: textSecondary }]}>Cancelar</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.modalBtn, { backgroundColor: accentColor, borderColor: accentColor }, submitting && { opacity: 0.6 }]}
                                onPress={handleCreate}
                                disabled={submitting}
                                accessibilityRole="button" accessibilityLabel="Confirmar registro de hora extra"
                                accessibilityState={{ disabled: submitting }}
                            >
                                {submitting ? (
                                    <ActivityIndicator color={accentText} size="small" />
                                ) : (
                                    <Text style={[styles.modalBtnText, { color: accentText }]}>Registrar</Text>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    backBtn: {
        flexDirection: 'row', alignItems: 'center', height: 38, borderRadius: 9999,
        backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, gap: 6,
    },
    cajaAviso: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        marginHorizontal: 16, marginTop: 16, padding: 14,
        borderRadius: BorderRadius.card, borderWidth: 1,
    },
    cajaAvisoText: { flex: 1, fontSize: 13, fontFamily: FontFamily.bold },
    listContent: { ...contentColumn, paddingHorizontal: 16, paddingBottom: tabBarBottomPadding, paddingTop: 6 },

    pager: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 16, paddingVertical: 16,
    },
    pagerBtn: {
        width: 40, height: 40, borderRadius: 20, borderWidth: 1,
        alignItems: 'center', justifyContent: 'center',
    },
    pagerText: { fontSize: 13, fontFamily: FontFamily.bold },

    emptyCard: { borderRadius: 16, padding: 40, alignItems: 'center', marginTop: 20, marginHorizontal: 16 },
    emptyText: { fontSize: 14, marginTop: 12, textAlign: 'center' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    modalCard: {
        borderTopLeftRadius: BorderRadius.card, borderTopRightRadius: BorderRadius.card, borderWidth: 1,
        padding: 20, paddingBottom: 28, maxHeight: '90%',
    },
    modalHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, gap: 12 },
    modalTitle: { fontSize: 18, fontFamily: FontFamily.extrabold },
    modalSubtitle: { fontSize: 12, fontFamily: FontFamily.medium, marginTop: 2 },
    fieldLabel: { fontSize: 12, fontFamily: FontFamily.bold, marginBottom: 6, marginTop: 8 },
    input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, fontFamily: FontFamily.semibold },
    employeeList: { borderWidth: 1, borderRadius: 12, marginTop: 8, overflow: 'hidden' },
    employeeRow: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
    employeeName: { fontSize: 14, fontFamily: FontFamily.bold },
    employeeNick: { fontSize: 12, fontFamily: FontFamily.medium, marginTop: 1 },
    emptyEmployees: { fontSize: 13, fontFamily: FontFamily.medium, textAlign: 'center', paddingVertical: 20 },
    selectedEmployee: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    },
    selectedEmployeeText: { flex: 1, fontSize: 14, fontFamily: FontFamily.bold },
    fieldRow: { flexDirection: 'row', gap: 12 },
    totalPreview: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, marginTop: 18, paddingTop: 14 },
    totalPreviewLabel: { fontSize: 12, fontFamily: FontFamily.extrabold, letterSpacing: 0.5 },
    totalPreviewValue: { fontSize: 22, fontFamily: FontFamily.black },
    modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
    modalBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 14, paddingVertical: 13 },
    modalBtnText: { fontSize: 14, fontFamily: FontFamily.extrabold },
});
