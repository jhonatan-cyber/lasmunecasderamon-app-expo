import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import type { ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formColumn } from '@/constants/layout';
import { useAccentColor } from '@/hooks/useAccentColor';
import { useCartDraft } from '@/hooks/useCartDraft';
import { useCartExitGuard } from '@/features/ventas/hooks/useCartExitGuard';
import { useConfigValue } from '@/hooks/useConfigValue';
import { useNuevaVenta } from '@/features/ventas/hooks/useNuevaVenta';
import { useResponsiveMetrics } from '@/hooks/useResponsiveMetrics';
import {
  bottleMixerUnits,
  requiresShortMixer,
} from '@/hooks/utils/productConfiguration';
import { adjuntarBaucher } from '@/utils/baucherPicker';
import type { PaymentMethod } from '@/types/payment';

type FaltanteCheckout = 'cash' | 'payment' | 'receipt' | null;

export function useNuevaVentaScreen() {
  const {
    accentColor,
    isDark,
    bg,
    cardBg,
    textPrimary,
    textSecondary,
    borderColor,
    accentOnSurface,
  } = useAccentColor();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { isTablet } = useResponsiveMetrics();
  const splitVentaPct = Number(
    useConfigValue('comisiones', 'split_tarjeta_venta', '51'),
  );
  const splitPropinaPct = Number(
    useConfigValue('comisiones', 'split_tarjeta_propina', '49'),
  );

  const venta = useNuevaVenta();
  const { state, dispatch, totals, servicioId } = venta;
  const {
    refreshing,
    cajaAbierta,
    cart,
    selectedCliente,
    selectedSegundoCliente,
    clientes,
    metodoPago,
    submitting,
  } = state;
  const clearDraft = useCartDraft(
    `sales:${servicioId || 'general'}`,
    state.cart,
    (saved) => dispatch({ type: 'SET_CART', payload: saved }),
  );
  const [reviewingSale, setReviewingSale] = useState(false);
  const [baucherFoto, setBaucherFoto] = useState<string | null>(null);
  const [clientSelectionTarget, setClientSelectionTarget] = useState<
    'primary' | 'secondary'
  >('primary');
  const [sections, setSections] = useState({
    categories: true,
    detalles: true,
    carrito: true,
    bebidas: true,
    soda: true,
    pago: true,
  });

  const cartItemCount = cart.reduce(
    (sum, item) => sum + (item.quantity || 1),
    0,
  );

  const setSaleFlowStep = (review: boolean) => {
    setReviewingSale(review);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
  };

const { discardPromptVisible, confirmDiscard, cancelDiscard } =
    useCartExitGuard({
      enabled: cart.length > 0 && !submitting,
      onStepBack: () => {
        if (!reviewingSale) return false;
        setSaleFlowStep(false);
        return true;
      },
      onDiscard: () => {
        clearDraft();
        dispatch({ type: 'SET_CART', payload: [] });
      },
    });

const needsBottleMixer = cart.some(
    (item) => item.tipo_venta !== 'shot' && bottleMixerUnits(item) > 0,
  );
  const needsShortMixer = cart.some((item) => requiresShortMixer(item));

  const toggleSection = (key: keyof typeof sections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleAdjuntarBaucher = useCallback(async () => {
    const dataUrl = await adjuntarBaucher('NuevaVenta:baucher');
    if (dataUrl) setBaucherFoto(dataUrl);
  }, []);

  const firstCajaFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstCajaFocus.current) {
        firstCajaFocus.current = false;
        return;
      }
      void venta.refreshCajaStatus();
    }, [venta.refreshCajaStatus]),
  );

  const spacing = isTablet ? 24 : 16;
  const borderRadius = isTablet ? 28 : 24;

  const isReadyToSubmit =
    cajaAbierta !== false &&
    cart.length > 0 &&
    !!metodoPago &&
    (metodoPago !== 'transferencia' || !!baucherFoto);

  const missingReason: FaltanteCheckout =
    cajaAbierta === false
      ? 'cash'
      : !metodoPago
        ? 'payment'
        : metodoPago === 'transferencia' && !baucherFoto
          ? 'receipt'
          : null;

  const dynamicStyles = {
    scrollContent: {
      ...formColumn,
      padding: spacing,
      paddingBottom: cart.length > 0 ? insets.bottom + 120 : 100,
    },
    section: { padding: spacing, borderRadius, marginBottom: spacing },
    summaryCard: { padding: spacing + 8, borderRadius: borderRadius + 4 },
    submitBtn: { height: isTablet ? 70 : 60, borderRadius: isTablet ? 24 : 20 },
    selectorBtn: {
      padding: isTablet ? 18 : 14,
      borderRadius: isTablet ? 20 : 16,
    },
  };

const handleRemoveFromSearch = (item: unknown, choice: unknown) => {
    const producto = item as {
      id?: string | number;
      id_producto?: string | number;
    };
    const productId = String(producto.id || producto.id_producto);
    const choiceIsShot = choice === 'shot' || choice === 'shot_anfitriona';
    const choiceAnfitriona = choice === 'shot_anfitriona';
    const idx = cart.findIndex((ci) => {
      const ciProductId = String(
        ci.id || ci.id_producto || ci.producto_id || '',
      );
      if (ciProductId !== productId) return false;
      const ciTipo = ci.tipo_venta || 'botella';
      if (choiceIsShot && ciTipo === 'shot') {
        return (ci.shot_anfitriona ?? false) === choiceAnfitriona;
      }
      if (!choiceIsShot && ciTipo === 'botella') {
        return (
          (ci.botella_anfitriona ?? true) ===
          (choice !== 'botella_sin_anfitriona')
        );
      }
      return false;
    });
    if (idx >= 0) {
      venta.removeFromCart(idx);
    }
  };

  const handleOpenRoomModal = () => {
    dispatch({ type: 'SET_MODAL_VISIBLE', modal: 'room', visible: true });
  };

  const handleOpenClientModal = () => {
    setClientSelectionTarget('primary');
    dispatch({ type: 'SET_MODAL_VISIBLE', modal: 'client', visible: true });
  };

const handlePressSecondaryClient = () => {
    if (selectedSegundoCliente) {
      dispatch({ type: 'SET_SELECTED_SEGUNDO_CLIENTE', payload: null });
    } else {
      setClientSelectionTarget('secondary');
      dispatch({ type: 'SET_MODAL_VISIBLE', modal: 'client', visible: true });
    }
  };

  const handleSelectMetodoPago = (valor: PaymentMethod) => {
    if (valor !== 'transferencia') setBaucherFoto(null);
    dispatch({ type: 'SET_METODO_PAGO', payload: valor });
  };

const secondaryClientes = clientes.filter((cliente) => {
    const id = String(cliente.id_cliente ?? cliente.id);
    const primaryId = String(
      selectedCliente?.id_cliente ?? selectedCliente?.id ?? '',
    );
    return (
      id !== primaryId &&
      Number(cliente.saldo ?? cliente.saldo_prepago ?? 0) > 0
    );
  });

  const clientModalClients =
    clientSelectionTarget === 'secondary' ? secondaryClientes : clientes;

  const clienteParaModal =
    clientSelectionTarget === 'secondary'
      ? selectedSegundoCliente
      : selectedCliente;

  return {
    ...venta,
    refreshing,
    dispatch,
    totals,
    servicioId,
    accentColor,
    isDark,
    bg,
    cardBg,
    textPrimary,
    textSecondary,
    borderColor,
    accentOnSurface,
    router,
    insets,
    scrollRef,
    isTablet,
    splitVentaPct,
    splitPropinaPct,
    reviewingSale,
    setSaleFlowStep,
    baucherFoto,
    setBaucherFoto,
    handleAdjuntarBaucher,
    sections,
    toggleSection,
    clientSelectionTarget,
    discardPromptVisible,
    confirmDiscard,
    cancelDiscard,
    cartItemCount,
    needsBottleMixer,
    needsShortMixer,
    spacing,
    borderRadius,
    dynamicStyles,
    isReadyToSubmit,
    missingReason,
    handleRemoveFromSearch,
    handleOpenRoomModal,
    handleOpenClientModal,
    handlePressSecondaryClient,
    handleSelectMetodoPago,
    secondaryClientes,
    clientModalClients,
    clienteParaModal,
  };
}