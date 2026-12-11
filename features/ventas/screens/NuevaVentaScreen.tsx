import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
} from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PremiumHeader } from "@/components/ui/PremiumHeader";
import { PremiumAlert } from "@/components/ui/PremiumAlert";
import { ContextualHelp } from "@/components/ui/ContextualHelp";
import { ShotMixerSelector } from "@/components/shared/ShotMixerSelector";
import { CartList } from "@/features/ventas/components/CartList";
import { ClientSelectModal } from "@/components/cajero/forms/ClientSelectModal";
import { NuevaVentaHostessModal } from "@/features/ventas/components/nueva-venta/NuevaVentaHostessModal";
import { NuevaVentaModals } from "@/features/ventas/components/nueva-venta/NuevaVentaModals";
import { NuevaVentaSearch } from "@/features/ventas/components/nueva-venta/NuevaVentaSearch";
import { CajaClosedBanner } from "@/components/cajero/CajaClosedBanner";
import { OfflineStatusBanner } from "@/components/offline/OfflineStatusBanner";
import { RoomSelectModal } from "@/components/cajero/forms/RoomSelectModal";
import { CollapsibleSection } from "@/features/ventas/components/nueva-venta/CollapsibleSection";
import { CategoryGrid } from "@/features/ventas/components/nueva-venta/CategoryGrid";
import { PaymentSummaryCard } from "@/features/ventas/components/nueva-venta/PaymentSummaryCard";
import { StickyCheckoutBar } from "@/features/ventas/components/nueva-venta/StickyCheckoutBar";
import { BaucherCard } from "@/components/shared/BaucherCard";
import { DetallesSection } from "@/features/ventas/components/nueva-venta/DetallesSection";
import { MetodoPagoSection } from "@/features/ventas/components/nueva-venta/MetodoPagoSection";
import { NuevaVentaSkeleton } from "@/features/ventas/components/nueva-venta/NuevaVentaSkeleton";
import { styles } from "@/features/ventas/components/nueva-venta/styles";
import { FontFamily } from "@/constants/fonts";
import { useNuevaVentaScreen } from "@/features/ventas/hooks/useNuevaVentaScreen";

export default function NuevaVentaScreen() {
  const {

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
    spacing,
    borderRadius,
    dynamicStyles,
    splitVentaPct,
    splitPropinaPct,

    state,
    dispatch,
    totals,
    servicioId,
    servicioAnfitrionas,
    servicioNombre,
    hasCommissionItem,
    fromCache,
    onRefresh,
    handleLoadPrepago,
    handleOpenCategory,
    handlePressAddProduct,
    addProductToCart,
    removeFromCart,
    updateQuantity,
    handleSubmit,
    handleToggleHostess,
    searchProducto,
    setSearchProducto,
    searchResults,
    searchLoading,
    handleSearchNow,
    handleClearSearch,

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
  } = useNuevaVentaScreen();

  const {
    loadingInitial,
    refreshing,
    anfitrionas,
    habitaciones,
    clientes,
    cajaAbierta,
    cart,
    selectedCliente,
    selectedSegundoCliente,
    selectedHabitacion,
    metodoPago,
    enableTip,
    selectedTime,
    categories,
    modalOpen,
    modalCategoria,
    modalProducts,
    modalLoading,
    modalHostessSelections,
    hostessSelectionTarget,
    hostessSubModalVisible,
    roomModalVisible,
    clientModalVisible,
    submitting,
    loadModalVisible,
    loadingAmount,
    loadingTargetClient,
    loadSubmitting,
    loadMetodoPago,
  } = state;

  if (loadingInitial)
    return (
      <NuevaVentaSkeleton
        bg={bg}
        cardBg={cardBg}
        borderColor={borderColor}
        spacing={spacing}
      />
    );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: bg }]}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style={isDark ? "light" : "dark"} />

      <PremiumHeader
        title={reviewingSale ? "Detalle de la venta" : "Nueva Venta"}
        subtitle={
          reviewingSale
            ? "Revisa los productos, asignaciones y método de pago"
            : fromCache
              ? "Datos guardados en el dispositivo"
              : "Selecciona productos y modalidades de venta"
        }
        connectionStatus={
          fromCache ? { isConnected: false, label: "Modo Offline" } : undefined
        }
        onBack={() =>
          reviewingSale ? setSaleFlowStep(false) : router.back()
        }
      />
      <OfflineStatusBanner
        pendientesHref={"/(app)/cajero/pendientes" as never}
      />

      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          dynamicStyles.scrollContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={accentColor}
          />
        }
      >
        {cajaAbierta === false && <CajaClosedBanner />}

        {!reviewingSale && (
          <ContextualHelp
            title="la nueva venta"
            steps={[
              {
                title: "Agrega productos",
                description: "Elige una categoría o busca el producto; selecciona su presentación y cantidad para añadirlo al carrito.",
              },
              {
                title: "Completa los detalles",
                description: "Asigna cliente, habitación o anfitriona cuando corresponda y revisa los datos de la venta.",
              },
              {
                title: "Revisa y cobra",
                description: "Confirma el carrito y el método de pago. Si es transferencia, adjunta el comprobante antes de registrar la venta.",
              },
            ]}
          />
        )}

        {!reviewingSale && (
          <NuevaVentaSearch
            searchProducto={searchProducto}
            onSearchChange={setSearchProducto}
            onSearchNow={handleSearchNow}
            onClearSearch={handleClearSearch}
            searchLoading={searchLoading}
            searchResults={searchResults}
            cart={cart}
            onAddProduct={handlePressAddProduct}
            onRemoveFromCart={handleRemoveFromSearch}
            accentColor={accentColor}
            cardBg={cardBg}
            textPrimary={textPrimary}
            textSecondary={textSecondary}
            borderColor={borderColor}
          />
        )}

{!reviewingSale && (
          <CollapsibleSection
            title="1. Selección de Categoría"
            collapsed={!sections.categories}
            onToggle={() => toggleSection("categories")}
            fontSize={13}
            fontFamily={FontFamily.black}
            accentColor={accentColor}
            accentOnSurface={accentOnSurface}
            textPrimary={textPrimary}
            borderColor={borderColor}
            cardBg={cardBg}
            contentStyle={{ paddingBottom: 14 }}
          >
            <CategoryGrid
              categories={categories}
              onSelect={handleOpenCategory}
              accentColor={accentColor}
              textPrimary={textPrimary}
              borderColor={borderColor}
              cardBg={cardBg}
            />
          </CollapsibleSection>
        )}

{reviewingSale && (
          <DetallesSection
            collapsed={!sections.detalles}
            onToggle={() => toggleSection("detalles")}
            fontSize={isTablet ? 16 : 13}
            borderRadius={borderRadius}
            padding={spacing}
            spacing={spacing}
            accentColor={accentColor}
            accentOnSurface={accentOnSurface}
            textPrimary={textPrimary}
            textSecondary={textSecondary}
            borderColor={borderColor}
            cardBg={cardBg}
            selectorBtnStyle={dynamicStyles.selectorBtn}
            servicioId={servicioId}
            servicioNombre={servicioNombre}
            hasCommissionItem={hasCommissionItem}
            selectedHabitacion={selectedHabitacion}
            selectedTime={selectedTime}
            selectedCliente={selectedCliente}
            onOpenRoomModal={handleOpenRoomModal}
            onOpenClientModal={handleOpenClientModal}
            onTimeChange={(t) =>
              dispatch({ type: "SET_SELECTED_TIME", payload: t })
            }
          />
        )}

{reviewingSale && (
          <CollapsibleSection
            title="3. Carrito"
            collapsed={!sections.carrito}
            onToggle={() => toggleSection("carrito")}
            accentColor={accentColor}
            accentOnSurface={accentOnSurface}
            textPrimary={textPrimary}
            borderColor={borderColor}
            cardBg={cardBg}
          >
            <CartList
              items={cart as any}
              onUpdateQuantity={updateQuantity}
              onRemove={removeFromCart}
              title={""}
            />
          </CollapsibleSection>
        )}

{reviewingSale && needsBottleMixer && (
          <CollapsibleSection
            title="Bebidas"
            collapsed={!sections.bebidas}
            onToggle={() => toggleSection("bebidas")}
            accentColor={accentColor}
            accentOnSurface={accentOnSurface}
            textPrimary={textPrimary}
            borderColor={borderColor}
            cardBg={cardBg}
          >
            <ShotMixerSelector
              bottle
              compact
              items={cart.map((p) => ({
                ...p,
                nombre: p.nombre || p.name || "",
                cantidad: p.quantity,
              }))}
              onChangeBottle={(index, sabores) =>
                dispatch({
                  type: "SET_CART",
                  payload: cart.map((p, i) =>
                    i === index ? { ...p, acompanamiento_botella: sabores } : p,
                  ),
                })
              }
            />
          </CollapsibleSection>
        )}

        {reviewingSale && needsShortMixer && (
          <CollapsibleSection
            title="Bebida para los cortos"
            collapsed={!sections.soda}
            onToggle={() => toggleSection("soda")}
            accentColor={accentColor}
            accentOnSurface={accentOnSurface}
            textPrimary={textPrimary}
            borderColor={borderColor}
            cardBg={cardBg}
          >
            <ShotMixerSelector
              compact
              items={cart.map((p) => ({
                ...p,
                nombre: p.nombre || p.name || "",
                cantidad: p.quantity,
              }))}
              onChange={(index, mixer) =>
                dispatch({
                  type: "SET_CART",
                  payload: cart.map((p, i) =>
                    i === index ? { ...p, acompanamiento_corto: mixer } : p,
                  ),
                })
              }
            />
          </CollapsibleSection>
        )}

{reviewingSale && (
          <MetodoPagoSection
            collapsed={!sections.pago}
            onToggle={() => toggleSection("pago")}
            fontSize={isTablet ? 16 : 13}
            borderRadius={borderRadius}
            padding={spacing}
            spacing={spacing}
            accentColor={accentColor}
            accentOnSurface={accentOnSurface}
            textPrimary={textPrimary}
            borderColor={borderColor}
            cardBg={cardBg}
            selectorBtnStyle={dynamicStyles.selectorBtn}
            metodoPago={metodoPago}
            selectedCliente={selectedCliente}
            selectedSegundoCliente={selectedSegundoCliente}
            secondaryClientes={secondaryClientes}
            onSelectMetodo={handleSelectMetodoPago}
            onPressSecondaryClient={handlePressSecondaryClient}
          />
        )}

        {reviewingSale && metodoPago === "transferencia" && (
          <BaucherCard
            baucherFoto={baucherFoto}
            accentColor={accentColor}
            onAttach={handleAdjuntarBaucher}
            onRemove={() => setBaucherFoto(null)}
          />
        )}

        {reviewingSale && (
          <PaymentSummaryCard
            cart={cart}
            totals={totals}
            enableTip={enableTip}
            metodoPago={metodoPago}
            cajaAbierta={cajaAbierta}
            baucherFoto={baucherFoto}
            splitVentaPct={splitVentaPct}
            splitPropinaPct={splitPropinaPct}
            cardBg={cardBg}
            borderColor={borderColor}
            textPrimary={textPrimary}
            textSecondary={textSecondary}
            accentColor={accentColor}
            spacing={spacing}
            borderRadius={borderRadius}
            onToggleTip={(val: boolean) =>
              dispatch({ type: "SET_ENABLE_TIP", payload: val })
            }
            onDispatchCart={dispatch}
          />
        )}
      </ScrollView>

      {cart.length > 0 && (
        <StickyCheckoutBar
          cart={cart}
          totals={totals}
          submitting={submitting}
          cajaAbierta={cajaAbierta}
          isReadyToSubmit={isReadyToSubmit}
          missingReason={missingReason}
          cardBg={cardBg}
          borderColor={borderColor}
          textPrimary={textPrimary}
          textSecondary={textSecondary}
          accentColor={accentColor}
          bottomInset={insets.bottom}
          scrollRef={scrollRef}
          step={reviewingSale ? "review" : "catalog"}
          onReview={() => setSaleFlowStep(true)}
          onSubmit={() => handleSubmit(baucherFoto)}
        />
      )}

      <PremiumAlert
        visible={discardPromptVisible}
        title="Descartar venta"
        message={
          cartItemCount === 1
            ? "Vas a salir y se perderá 1 ítem cargado."
            : `Vas a salir y se perderán ${cartItemCount} ítems cargados.`
        }
        type="warning"
        showCancel
        confirmText="Descartar"
        cancelText="Seguir editando"
        onConfirm={confirmDiscard}
        onCancel={cancelDiscard}
      />

<NuevaVentaModals
        styles={styles}
        accentColor={accentColor}
        cardBg={cardBg}
        borderColor={borderColor}
        textPrimary={textPrimary}
        textSecondary={textSecondary}
        isDark={isDark}
        categoryModalVisible={modalOpen}
        modalCategoria={modalCategoria}
        modalProducts={modalProducts}
        modalLoading={modalLoading}
        selectedTime={selectedTime}
        timeModalVisible={false}
        loadModalVisible={loadModalVisible}
        loadingTargetClient={loadingTargetClient}
        loadingAmount={loadingAmount}
        loadMetodoPago={loadMetodoPago}
        loadSubmitting={loadSubmitting}
        cart={cart}
        cartItemCount={cart.length}
        onCloseCategoryModal={() =>
          dispatch({
            type: "SET_MODAL_VISIBLE",
            modal: "category",
            visible: false,
          })
        }
        onPressAddProduct={handlePressAddProduct}
        onRemoveFromCart={handleRemoveFromSearch}
        onCloseTimeModal={() =>
          dispatch({ type: "SET_MODAL_VISIBLE", modal: "time", visible: false })
        }
        onSelectTime={(time) =>
          dispatch({ type: "SET_SELECTED_TIME", payload: time })
        }
        onCloseLoadModal={() =>
          dispatch({ type: "SET_LOAD_MODAL", visible: false })
        }
        onLoadAmountChange={(value) =>
          dispatch({ type: "SET_LOAD_AMOUNT", payload: value })
        }
        onLoadMetodoPagoChange={(value) =>
          dispatch({ type: "SET_LOAD_METODO_PAGO", payload: value })
        }
        onConfirmLoad={handleLoadPrepago}
      />
      <RoomSelectModal
        visible={roomModalVisible}
        rooms={habitaciones}
        requireCompleteConfig
        selectedRoomId={
          selectedHabitacion?.id || selectedHabitacion?.id_habitacion
        }
        onClose={() =>
          dispatch({ type: "SET_MODAL_VISIBLE", modal: "room", visible: false })
        }
        onSelect={(room) => {
          dispatch({ type: "SET_SELECTED_HABITACION", payload: room as any });
          dispatch({
            type: "SET_MODAL_VISIBLE",
            modal: "room",
            visible: false,
          });
        }}
      />
      <ClientSelectModal
        visible={clientModalVisible}
        clients={clientModalClients}
        selectedIds={
          clienteParaModal
            ? [clienteParaModal.id_cliente || clienteParaModal.id]
            : []
        }
        max={1}
        onClose={() =>
          dispatch({
            type: "SET_MODAL_VISIBLE",
            modal: "client",
            visible: false,
          })
        }
        onLoadBalance={(client) =>
          dispatch({
            type: "SET_LOAD_MODAL",
            visible: true,
            client: client as any,
          })
        }
        onToggle={(id) => {
          const cl = clientes.find(
            (c) => String(c.id_cliente || c.id) === String(id),
          );
          dispatch({
            type: clientSelectionTarget === "secondary"
              ? "SET_SELECTED_SEGUNDO_CLIENTE"
              : "SET_SELECTED_CLIENTE",
            payload: cl || null,
          });
          dispatch({
            type: "SET_MODAL_VISIBLE",
            modal: "client",
            visible: false,
          });
        }}
      />
      <NuevaVentaHostessModal
        servicioAnfitrionas={servicioAnfitrionas}
        visible={hostessSubModalVisible && hostessSelectionTarget !== null}
        hostesses={anfitrionas}
        selectedIds={
          hostessSelectionTarget
            ? modalHostessSelections[hostessSelectionTarget.productId] || []
            : []
        }
        selectionTarget={hostessSelectionTarget}
        showToast={() => { }}
        onToggleHostess={handleToggleHostess}
        onClose={() => dispatch({ type: "SET_HOSTESS_TARGET", target: null })}
        onConfirmProduct={async (product) => {
          await addProductToCart(product);
          dispatch({ type: "SET_HOSTESS_TARGET", target: null });
        }}
      />
    </KeyboardAvoidingView>
  );
}
