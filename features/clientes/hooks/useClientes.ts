import { useCallback, useState, useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { showToast } from '@/utils/toast-lazy';
import { cajaService } from '@/services';
import { useAccentColor } from '@/hooks/useAccentColor';
import { useResponsiveMetrics } from '@/hooks/useResponsiveMetrics';
import { clientesService } from '@/services';
import type { PrepagoPayload } from '@/services/clientes';
import { PaymentMethod } from '@/types/payment';
import { useDebouncedEventListener } from '@/hooks/useDebouncedEventListener';
import { REALTIME_EVENT_NAMES } from '@/utils/realtime';
import logger from '@/utils/logger';
import { formatAmountInput, stripAmountInput } from '@/utils/money';
import type { Client } from '@/features/clientes/types/cliente';

export function useClientes() {
    const theme = useAccentColor();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { isTablet } = useResponsiveMetrics();

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [clients, setClients] = useState<Client[]>([]);
    const [search, setSearch] = useState("");
    const [cajaAbierta, setCajaAbierta] = useState<boolean | null>(null);
    const [clientModalVisible, setClientModalVisible] = useState(false);
    const [loadModalVisible, setLoadModalVisible] = useState(false);
    const [editingClient, setEditingClient] = useState<Client | null>(null);
    const [loadingAmount, setLoadingAmount] = useState("");
    const [loadMetodoPago, setLoadMetodoPago] = useState<PaymentMethod>('efectivo');
    const [submitting, setSubmitting] = useState(false);
    const [historyModalVisible, setHistoryModalVisible] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyData, setHistoryData] = useState<unknown[]>([]);
    const [refreshingHistory, setRefreshingHistory] = useState(false);
    const [primaryMethod, setPrimaryMethod] = useState<PaymentMethod>('efectivo');
    const [secondaryMethod, setSecondaryMethod] = useState<PaymentMethod>('transferencia');
    const [primaryAmount, setPrimaryAmount] = useState("");
    const [secondaryAmount, setSecondaryAmount] = useState("");
    const [formName, setFormName] = useState("");
    const [formLastName, setFormLastName] = useState("");
    const [formRun, setFormRun] = useState("");
    const [formPhone, setFormPhone] = useState("");
    const [loadBaucherFoto, setLoadBaucherFoto] = useState<string | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Client | null>(null);

    const fetchClients = useCallback(async (showRefreshing = false, signal?: AbortSignal) => {
        if (showRefreshing) setRefreshing(true);
        else setLoading(true);

        try {
            const res = await clientesService.list(signal);
            const listData = res as unknown as { success: boolean; data: Client[] };
            if (Array.isArray(res)) {
                setClients(res as Client[]);
            } else if (listData.success) {
                setClients(listData.data || []);
            }
        } catch (error: any) {
            logger.fetchError(error, { context: 'Clientes:fetchClients' });
            showToast({ type: 'error', text1: 'Error', text2: error.message || 'No se pudieron descargar los clientes' });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    const refreshCajaStatus = useCallback(async () => {
        try {
            const res = await cajaService.status();
            const data = (res as { success?: boolean; data?: { hasOpenCaja?: boolean } })?.data;

            if ((res as { success?: boolean })?.success && typeof data?.hasOpenCaja === 'boolean') {
                setCajaAbierta(data.hasOpenCaja);
            }
        } catch {
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            const ac = new AbortController();
            fetchClients(true, ac.signal);
            refreshCajaStatus();
            return () => ac.abort();
        }, [fetchClients, refreshCajaStatus])
    );

    useDebouncedEventListener(
        REALTIME_EVENT_NAMES.refreshClients,
        useCallback(() => {
            void fetchClients(false);
        }, [fetchClients]),
    );

    const filteredClients = useMemo(() => {
        let list = [...clients];
        if (search) {
            const s = search.toLowerCase();
            list = list.filter(c =>
                (c.name?.toLowerCase().includes(s)) ||
                (c.lastName?.toLowerCase().includes(s)) ||
                (c.run?.toLowerCase().includes(s)) ||
                (c.phone?.toLowerCase().includes(s))
            );
        }
        return list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }, [clients, search]);

    const totals = useMemo(() => {
        return filteredClients.reduce((acc, client) => {
            acc.totalSaldo += Number(client.saldo || 0);
            acc.totalDeuda += Number(client.deuda || 0);
            return acc;
        }, { totalSaldo: 0, totalDeuda: 0 });
    }, [filteredClients]);

    const handleOpenEdit = useCallback((client: Client) => {
        setEditingClient(client);
        setFormName(client.name || "");
        setFormLastName(client.lastName || "");
        setFormRun(client.run || "");
        setFormPhone(client.phone || "");
        setClientModalVisible(true);
    }, []);

    const handleOpenNew = useCallback(() => {
        setEditingClient(null);
        setFormName("");
        setFormLastName("");
        setFormRun("");
        setFormPhone("");
        setClientModalVisible(true);
    }, []);

    const handleSaveClient = async () => {
        if (!formName || !formLastName) {
            showToast({ type: 'error', text1: 'Error', text2: 'Nombre y apellido son obligatorios' });
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                id: editingClient?.id,
                name: formName,
                lastName: formLastName,
                run: formRun,
                phone: formPhone
            };

            const res = editingClient
                ? await clientesService.update(editingClient.id, payload)
                : await clientesService.create(payload);

            const data = res.data;
            if (Array.isArray(data)) {
                setClients(data as Client[]);
            } else {
                setClients(prev => {
                    if (editingClient) {
                        return prev.map(c => c.id === editingClient.id ? (data as Client) : c);
                    }
                    return [data as Client, ...prev];
                });
            }
            showToast({ type: 'success', text1: 'Éxito', text2: editingClient ? 'Cliente actualizado' : 'Cliente creado' });
            setClientModalVisible(false);
            fetchClients(true);
        } catch (error: any) {
            logger.captureException(error, { context: 'Clientes:saveClient' });
            showToast({ type: 'error', text1: 'Error', text2: error.message || 'Error de conexión' });
        } finally {
            setSubmitting(false);
        }
    };

    const handleOpenLoad = useCallback((client: Client) => {
        setEditingClient(client);
        setLoadingAmount("");
        setLoadMetodoPago('efectivo');
        setPrimaryAmount("");
        setSecondaryAmount("");
        setLoadBaucherFoto(null);
        setLoadModalVisible(true);
    }, []);

    const fetchHistory = useCallback(async (clientId: string | number) => {
        try {
            const res = await clientesService.getHistory(clientId);
            if (Array.isArray(res)) {
                setHistoryData(res as unknown[]);
            } else {
                const historyRes = res as unknown as { success: boolean; data: any[] };
                if (historyRes.success && Array.isArray(historyRes.data)) {
                    setHistoryData(historyRes.data);
                } else {
                    setHistoryData([]);
                }
            }
        } catch (error) {
            logger.fetchError(error, { context: 'Clientes:fetchHistory' });
        } finally {
            setHistoryLoading(false);
            setRefreshingHistory(false);
        }
    }, []);

    const handleOpenHistory = useCallback(async (client: Client) => {
        setEditingClient(client);
        setHistoryModalVisible(true);
        setHistoryLoading(true);
        setHistoryData([]);
        fetchHistory(client.id);
    }, [fetchHistory]);

    const formatCurrency = formatAmountInput;
    const unformatCurrency = stripAmountInput;

    const handleLoadBalance = async () => {
        const rawAmount = unformatCurrency(loadingAmount);
        if (!editingClient || !rawAmount || isNaN(Number(rawAmount)) || Number(rawAmount) <= 0) {
            showToast({ type: 'error', text1: 'Error', text2: 'Ingrese un monto válido' });
            return;
        }

if (cajaAbierta === false) {
            showToast({ type: 'error', text1: 'Caja Cerrada', text2: 'No se pueden realizar ventas sin una caja abierta.' });
            return;
        }

        if (loadMetodoPago === 'mixto') {
            const pAmount = Number(unformatCurrency(primaryAmount)) || 0;
            const sAmount = Number(unformatCurrency(secondaryAmount)) || 0;
            if (pAmount + sAmount !== Number(rawAmount)) {
                showToast({ type: 'error', text1: 'Error', text2: `Los montos no coinciden con el total ($${Number(rawAmount).toLocaleString()})` });
                return;
            }
        }

        setSubmitting(true);
        try {
            const body: PrepagoPayload = {
                cliente_id: editingClient.id,
                monto: Number(rawAmount),
                tipo: 'CARGA',
                metodo_pago: loadMetodoPago,
                motivo: 'Carga de saldo prepago (Módulo Clientes)'
            };

            const hasTransferencia =
              loadMetodoPago === 'transferencia' ||
              (loadMetodoPago === 'mixto' &&
                (primaryMethod === 'transferencia' || secondaryMethod === 'transferencia'));

            if (hasTransferencia && loadBaucherFoto) {
                (body as any).metadatos = { baucher_foto: loadBaucherFoto };
            }

            if (loadMetodoPago === 'mixto') {
                body.pagos_mixtos = [
                    { metodo: primaryMethod, monto: Number(unformatCurrency(primaryAmount)) },
                    { metodo: secondaryMethod, monto: Number(unformatCurrency(secondaryAmount)) }
                ];
            }

            const res = await clientesService.prepago(body);
            const prepagoRes = res as unknown as { success: boolean; message?: string };

            if (prepagoRes.success) {
                showToast({ type: 'success', text1: 'Éxito', text2: 'Saldo cargado correctamente' });
                setLoadModalVisible(false);
                await fetchClients(true);
            } else {
                showToast({ type: 'error', text1: 'Error', text2: prepagoRes.message || 'Error al cargar saldo' });
            }
        } catch (error: any) {
            logger.fetchError(error, { context: 'Clientes:loadBalance' });
            showToast({ type: 'error', text1: 'Error', text2: error.message || 'Error de conexión' });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = useCallback(async (client: Client) => {
        setDeleteConfirm(null);
        try {
            const res = await clientesService.delete(client.id);
            const data = res.data;
            if (Array.isArray(data)) {
                setClients(prev => prev.filter(c => c.id !== client.id));
            } else {
                const delRes = data as unknown as { success: boolean; message?: string };
                if (delRes.success || delRes.message) {
                    showToast({ type: 'success', text1: 'Eliminado', text2: 'Cliente eliminado correctamente' });
                    fetchClients(true);
                }
            }
        } catch (error: any) {
            showToast({ type: 'error', text1: 'Error', text2: error.message || 'No se pudo eliminar' });
        }
    }, [fetchClients]);

    const confirmDelete = useCallback((client: Client) => {
        if ((client.saldo || 0) > 0) {
            showToast({
                type: 'error',
                text1: 'No se puede eliminar',
                text2: 'El cliente tiene saldo pendiente. Debe ser cero para eliminar.'
            });
            return;
        }
        setDeleteConfirm(client);
    }, []);

    return {
        ...theme,
        router,
        insets,
        isTablet,
        loading,
        refreshing,
        clients,
        search,
        setSearch,
        cajaAbierta,
        refreshCajaStatus,
        clientModalVisible,
        setClientModalVisible,
        loadModalVisible,
        setLoadModalVisible,
        editingClient,
        loadingAmount,
        setLoadingAmount,
        loadMetodoPago,
        setLoadMetodoPago,
        loadBaucherFoto,
        setLoadBaucherFoto,
        submitting,
        historyModalVisible,
        setHistoryModalVisible,
        historyLoading,
        historyData,
        refreshingHistory,
        setRefreshingHistory,
        primaryMethod,
        setPrimaryMethod,
        secondaryMethod,
        setSecondaryMethod,
        primaryAmount,
        setPrimaryAmount,
        secondaryAmount,
        setSecondaryAmount,
        formName,
        setFormName,
        formLastName,
        setFormLastName,
        formRun,
        setFormRun,
        formPhone,
        setFormPhone,
        fetchClients,
        filteredClients,
        totals,
        handleOpenEdit,
        handleOpenNew,
        handleSaveClient,
        handleOpenLoad,
        fetchHistory,
        handleOpenHistory,
        formatCurrency,
        unformatCurrency,
        handleLoadBalance,
        confirmDelete,
        deleteConfirm,
        setDeleteConfirm,
        handleDelete
    };
}