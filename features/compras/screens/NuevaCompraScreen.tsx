import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import { useCallback } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BASE_URL } from '@/api/base-url';
import { Campo } from '@/features/compras/components/nueva-compra/Campo';
import { ConfirmacionStep } from '@/features/compras/components/nueva-compra/ConfirmacionStep';
import { LineaCard } from '@/features/compras/components/nueva-compra/LineaCard';
import { styles } from '@/features/compras/components/nueva-compra/styles';
import { PASOS } from '@/features/compras/types/nueva-compra';
import { DatePickerModal } from '@/components/ui/DatePickerModal';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { PremiumAlert } from '@/components/ui/PremiumAlert';
import { PremiumHeader } from '@/components/ui/PremiumHeader';
import { SearchBar } from '@/components/ui/SearchBar';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { Stepper } from '@/components/ui/Stepper';
import { Colors } from '@/constants/theme';
import { useAccentColor } from '@/hooks/useAccentColor';
import { useNuevaCompra } from '@/features/compras/hooks/useNuevaCompra';
import type { CompraCatalogItem } from '@/services/compras';
import { hoyISO } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

const iconoCategoria = (nombre: string): keyof typeof Ionicons.glyphMap => {
  const n = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (/cigarr|tabaco/.test(n)) return 'flame-outline';
  if (/vino|champagne|espumante/.test(n)) return 'wine-outline';
  if (/cerveza|beer/.test(n)) return 'beer-outline';
  if (/coctel|licor|destilad|vodka|whisky|ron|pisco|tequila/.test(n)) return 'wine-outline';
  if (/cafe|te\b|infusion/.test(n)) return 'cafe-outline';
  if (/agua|bebida|jugo|gaseosa|energetic/.test(n)) return 'water-outline';
  if (/pizza/.test(n)) return 'pizza-outline';
  if (/sandwich|hamburgues|comida rapida|snack/.test(n)) return 'fast-food-outline';
  if (/postre|dulce|torta|pastel|helado/.test(n)) return 'ice-cream-outline';
  if (/comida|alimento|plato|entrada|picoteo/.test(n)) return 'restaurant-outline';
  return 'cube-outline';
};

export default function NuevaCompraScreen() {
  const insets = useSafeAreaInsets();
  const {
    accentColor,
    accentText,
    accentOnSurface,
    bg,
    cardBg,
    isDark,
    surfaceMuted,
    textPrimary,
    textSecondary,
    borderColor,
  } = useAccentColor();
  const errorColor = (isDark ? Colors.dark : Colors.light).error;

  const {
    categoriasFiltradas,
    filtrados,
    mostrandoProductos,
    seleccionados,
    lineas,
    lineaEnPicker,
    total,
    unidades,
    loadingCatalog,
    catalogError,
    recargarCatalogo,
    paso,
    setPaso,
    busqueda,
    setBusqueda,
    setCategoriaSel,
    irACategorias,
    handleBack,
    proveedor,
    setProveedor,
    telefono,
    setTelefono,
    observaciones,
    setObservaciones,
    metodoPago,
    setMetodoPago,
    guardando,
    descartarVisible,
    setDescartarVisible,
    agregarItem,
    quitarItem,
    ajustarCantidad,
    setCampoLinea,
    continuarDetalles,
    registrar,
    descartar,
    fechaPicker,
    abrirFecha,
    seleccionarFecha,
    cerrarFecha,
  } = useNuevaCompra();

  const renderCatalogItem = useCallback(
    ({ item }: { item: CompraCatalogItem }) => {
      const activo = seleccionados.has(item.id);
      return (
        <Pressable
          onPress={() => (activo ? quitarItem(item.id) : agregarItem(item))}
          style={[
            styles.catalogCard,
            { backgroundColor: cardBg, borderColor: activo ? accentColor : borderColor },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`${activo ? 'Quitar' : 'Agregar'} ${item.producto_nombre} ${item.nombre}`}
          accessibilityState={{ selected: activo }}
        >
          <Image
            source={{
              uri:
                item.foto && item.foto !== 'default.png'
                  ? `${BASE_URL}/api/images/products/${encodeURIComponent(item.foto)}`
                  : `${BASE_URL}/api/images/products/default.png`,
            }}
            style={[styles.catalogPhoto, { backgroundColor: surfaceMuted }]}
          />
          <View style={styles.catalogInfo}>
            <Text style={[styles.catalogName, { color: textPrimary }]} numberOfLines={2}>
              {item.producto_nombre}
            </Text>
            <Text style={[styles.catalogMeta, { color: textSecondary }]} numberOfLines={1}>
              {item.nombre}
            </Text>
            <Text style={[styles.catalogMeta, { color: textSecondary }]}>
              Stock {Number(item.stock || 0)} · {formatCurrency(item.precio_compra)}
            </Text>
          </View>
          <View
            style={[
              styles.catalogAction,
              { backgroundColor: activo ? accentColor : `${accentColor}18` },
            ]}
          >
            <Ionicons
              name={activo ? 'checkmark' : 'add'}
              size={20}
              color={activo ? accentText : accentOnSurface}
            />
          </View>
        </Pressable>
      );
    },
    [seleccionados, quitarItem, agregarItem, cardBg, borderColor, accentColor, accentOnSurface, accentText, textPrimary, textSecondary, surfaceMuted],
  );

  const renderCategoria = useCallback(
    ({ item }: { item: { nombre: string; total: number } }) => (
      <Pressable
        onPress={() => {
          setBusqueda('');
          setCategoriaSel(item.nombre);
        }}
        style={[styles.catCard, { backgroundColor: cardBg, borderColor }]}
        accessibilityRole="button"
        accessibilityLabel={`${item.nombre}, ${item.total} presentaciones`}
      >
        <View style={[styles.catIcon, { backgroundColor: `${accentColor}18` }]}>
          <Ionicons name={iconoCategoria(item.nombre)} size={22} color={accentOnSurface} />
        </View>
        <Text style={[styles.catName, { color: textPrimary }]} numberOfLines={2}>
          {item.nombre}
        </Text>
        <Text style={[styles.catCount, { color: textSecondary }]}>
          {item.total} presentación{item.total === 1 ? '' : 'es'}
        </Text>
      </Pressable>
    ),
    [cardBg, borderColor, accentColor, accentOnSurface, textPrimary, textSecondary, setBusqueda, setCategoriaSel],
  );

  const headerSubtitle =
    paso === 1
      ? 'Elige la categoría y los productos que ingresan a bodega'
      : paso === 2
        ? 'Cantidades, precios y datos del proveedor'
        : 'Revisa y confirma la compra';

  if (loadingCatalog) {
    return (
      <View style={[styles.container, { backgroundColor: bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <PremiumHeader title="Nueva compra" subtitle="Cargando productos…" onBack={handleBack} />
        <View style={styles.skeletonWrap}>
          <SkeletonLoader width="100%" height={72} borderRadius={16} />
          <SkeletonLoader width="100%" height={72} borderRadius={16} />
          <SkeletonLoader width="100%" height={72} borderRadius={16} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: bg }]}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <PremiumHeader
        title="Nueva compra"
        subtitle={headerSubtitle}
        onBack={handleBack}
      />
      <View style={[styles.stepperWrapper, { backgroundColor: bg }]}>
        <Stepper steps={PASOS} currentStep={paso} />
      </View>

      {catalogError ? (
        <ErrorState
          title="No se pudo cargar el catálogo"
          message={catalogError}
          onRetry={recargarCatalogo}
        />
      ) : paso === 1 ? (
        <>
          <View style={styles.step1Header}>
            <SearchBar
              compact
              placeholder={mostrandoProductos ? 'Buscar presentación…' : 'Buscar categoría…'}
              value={busqueda}
              onChangeText={setBusqueda}
              onClear={() => setBusqueda('')}
            />
          </View>

          <View style={styles.sectionHeader}>
            {mostrandoProductos ? (
              <Pressable
                onPress={irACategorias}
                style={[styles.sectionBack, { backgroundColor: accentColor, borderColor: accentColor }]}
                accessibilityRole="button"
                accessibilityLabel="Volver a categorías"
              >
                <Ionicons name="chevron-back" size={14} color={accentText} />
                <Text style={[styles.sectionBackText, { color: accentText }]}>Categorías</Text>
              </Pressable>
            ) : (
              <>
                <Text style={[styles.sectionHeading, { color: textPrimary }]} numberOfLines={1}>
                  Selecciona una categoría
                </Text>
                <Text style={[styles.sectionHint, { color: textSecondary }]}>
                  Elige la categoría de los productos que ingresarán a la bodega.
                </Text>
              </>
            )}
          </View>

          {mostrandoProductos ? (
            <FlatList
              key="productos"
              data={filtrados}
              keyExtractor={item => item.id}
              renderItem={renderCatalogItem}
              contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (lineas.length ? 132 : 40) }]}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
                  <Ionicons name="cube-outline" size={44} color={textSecondary} />
                  <Text style={[styles.emptyText, { color: textSecondary }]}>
                    {busqueda.trim()
                      ? 'No hay presentaciones que coincidan.'
                      : 'Esta categoría no tiene productos disponibles.'}
                  </Text>
                </View>
              }
            />
          ) : (
            <FlatList
              key="categorias"
              data={categoriasFiltradas}
              keyExtractor={item => item.nombre}
              numColumns={2}
              columnWrapperStyle={styles.categoryRow}
              renderItem={renderCategoria}
              contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (lineas.length ? 132 : 40) }]}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
                  <Ionicons name="pricetags-outline" size={44} color={textSecondary} />
                  <Text style={[styles.emptyText, { color: textSecondary }]}>
                    {busqueda.trim()
                      ? 'No hay categorías que coincidan.'
                      : 'No hay categorías disponibles.'}
                  </Text>
                </View>
              }
            />
          )}

          {lineas.length > 0 && (
            <View
              style={[
                styles.footer,
                { backgroundColor: cardBg, borderColor, paddingBottom: insets.bottom + 12 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.footerLabel, { color: textSecondary }]}>
                  {lineas.length} ítem{lineas.length === 1 ? '' : 's'} · {unidades} un.
                </Text>
                <Text style={[styles.footerTotal, { color: textPrimary }]}>
                  {formatCurrency(total)}
                </Text>
              </View>
              <LoadingButton
                label="Continuar"
                onPress={() => setPaso(2)}
                style={styles.footerBtn}
              />
            </View>
          )}
        </>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={[
              styles.form,
              { paddingBottom: insets.bottom + 140 },
            ]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {paso === 2 ? (
              <>
                {lineas.map(linea => (
                  <LineaCard
                    key={linea.presentacion_id}
                    linea={linea}
                    onQuitar={quitarItem}
                    onAjustar={ajustarCantidad}
                    onCampo={setCampoLinea}
                    onAbrirFecha={abrirFecha}
                    accentColor={accentColor}
                    accentOnSurface={accentOnSurface}
                    bg={cardBg}
                    surfaceMuted={surfaceMuted}
                    borderColor={borderColor}
                    errorColor={errorColor}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                  />
                ))}

                <View style={[styles.section, { backgroundColor: cardBg, borderColor }]}>
                  <Text style={[styles.sectionTitle, { color: textSecondary }]}>
                    DATOS DEL PROVEEDOR
                  </Text>
                  <Campo
                    label="Proveedor (opcional)"
                    value={proveedor}
                    onChangeText={text =>
                      setProveedor(
                        text.replace(/(^|\s)(\p{L})/gu, (_, s: string, l: string) => s + l.toLocaleUpperCase('es')),
                      )
                    }
                    placeholder="Nombre del proveedor"
                    maxLength={120}
                    borderColor={borderColor}
                    surfaceMuted={surfaceMuted}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                  />
                  <Campo
                    label="Teléfono (opcional)"
                    value={telefono}
                    onChangeText={setTelefono}
                    placeholder="Teléfono del proveedor"
                    maxLength={30}
                    borderColor={borderColor}
                    surfaceMuted={surfaceMuted}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                  />
                  <Campo
                    label="Descripción (opcional)"
                    value={observaciones}
                    onChangeText={setObservaciones}
                    placeholder="Factura u otros detalles"
                    maxLength={500}
                    multiline
                    borderColor={borderColor}
                    surfaceMuted={surfaceMuted}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                  />
                  <Text style={[styles.fieldLabel, { color: textSecondary }]}>Método de pago</Text>
                  <View style={styles.metodosRow}>
                    {([
                      { id: 'efectivo', label: 'Efectivo' },
                      { id: 'transferencia', label: 'Transferencia' },
                      { id: 'tarjeta', label: 'Tarjeta' },
                    ] as const).map(op => {
                      const activo = metodoPago === op.id;
                      return (
                        <Pressable
                          key={op.id}
                          onPress={() => setMetodoPago(op.id)}
                          style={[
                            styles.metodoChip,
                            {
                              backgroundColor: activo ? accentColor : surfaceMuted,
                              borderColor: activo ? accentColor : borderColor,
                            },
                          ]}
                          accessibilityRole="button"
                          accessibilityState={{ selected: activo }}
                          accessibilityLabel={op.label}
                        >
                          <Text
                            style={[
                              styles.metodoText,
                              { color: activo ? accentText : textPrimary },
                            ]}
                          >
                            {op.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Text style={[styles.hint, { color: textSecondary }]}>
                    Se registra como dato de la compra; no genera un movimiento de caja.
                  </Text>
                </View>
              </>
            ) : (
              <ConfirmacionStep
                lineas={lineas}
                proveedor={proveedor}
                telefono={telefono}
                observaciones={observaciones}
                metodoPago={metodoPago}
                total={total}
                cardBg={cardBg}
                borderColor={borderColor}
                textPrimary={textPrimary}
                textSecondary={textSecondary}
                accentOnSurface={accentOnSurface}
              />
            )}
          </ScrollView>

          <View
            style={[
              styles.footer,
              { backgroundColor: cardBg, borderColor, paddingBottom: insets.bottom + 12 },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.footerLabel, { color: textSecondary }]}>
                {lineas.length} ítem{lineas.length === 1 ? '' : 's'} · {unidades} un.
              </Text>
              <Text style={[styles.footerTotal, { color: textPrimary }]}>{formatCurrency(total)}</Text>
            </View>
            {paso === 2 ? (
              <LoadingButton label="Continuar" onPress={continuarDetalles} style={styles.footerBtn} />
            ) : (
              <LoadingButton
                label="Registrar compra"
                onPress={registrar}
                loading={guardando}
                style={styles.footerBtn}
              />
            )}
          </View>
        </>
      )}

      <DatePickerModal
        visible={fechaPicker !== null}
        value={lineaEnPicker && fechaPicker ? lineaEnPicker[fechaPicker.campo] : ''}
        title={fechaPicker?.campo === 'fecha_elaboracion' ? 'Fecha de elaboración' : 'Fecha de vencimiento'}
        min={fechaPicker?.campo === 'fecha_vencimiento' ? hoyISO() : undefined}
        max={fechaPicker?.campo === 'fecha_elaboracion' ? hoyISO() : undefined}
        onSelect={seleccionarFecha}
        onClose={cerrarFecha}
      />

      <PremiumAlert
        visible={descartarVisible}
        title="Descartar compra"
        message={
          lineas.length === 1
            ? 'Vas a salir y se perderá 1 ítem cargado.'
            : `Vas a salir y se perderán ${lineas.length} ítems cargados.`
        }
        type="warning"
        showCancel
        confirmText="Descartar"
        cancelText="Seguir editando"
        onConfirm={descartar}
        onCancel={() => setDescartarVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}
