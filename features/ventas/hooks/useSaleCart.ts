import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  showToast,
  isChampagneProduct,
  getHostessLimit,
  openCategory,
  roomRequiredForSalePrice,
  MENSAJE_CHAMPAGNE_SIN_CONFIGURAR,
  faltaConfiguracionChampagne,
} from "@/hooks/utils/cartUtils";
import {
  resolverVentaProducto,
  type SaleChoice,
} from "@/hooks/utils/saleChoice";
import { esCortoAnfitriona } from "@/hooks/utils/hostessShortPrices";
import type { SaleTier } from "@/features/ventas/types/saleTier";
import type {
  VentaAction,
  VentaState,
} from "@/features/ventas/types/nueva-venta";

type UseSaleCartOptions = {
  state: VentaState;
  dispatch: Dispatch<VentaAction>;
  servicioId?: string;
  servicioAnfitrionas: string[];
  setServicioAnfitrionas: Dispatch<SetStateAction<string[]>>;
  getSaleTiers: (productId: string) => Promise<SaleTier[]>;
};

export function useSaleCart({
  state,
  dispatch,
  servicioId,
  servicioAnfitrionas,
  setServicioAnfitrionas,
  getSaleTiers,
}: UseSaleCartOptions) {
  const {
    anfitrionas,
    cart,
    modalQuantities,
    modalHostessSelections,
    saleChoices,
    hostessSelectionTarget,
  } = state;
  const cartRef = useRef(cart);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const handleOpenCategory = useCallback(
    (category: any) => openCategory(category, dispatch, { forSale: true }),
    [dispatch],
  );

  const addProductToCart = useCallback(
    async (prod: any) => {
      const id = prod.id || prod.id_producto;
      const tierProductId = String(
        prod.producto_id || prod.id_producto || prod.id,
      );

      if (isChampagneProduct(prod) && prod?.tipo_venta !== "shot") {
        const tiers = await getSaleTiers(tierProductId);
        if (faltaConfiguracionChampagne(prod.max_anfitrionas, tiers)) {
          showToast(
            "Champaña sin configurar",
            MENSAJE_CHAMPAGNE_SIN_CONFIGURAR,
          );
          return;
        }
      }

      const esShot = prod?.tipo_venta === "shot";
      const stockBar = Number(prod.stock_bar ?? 0);
      const hasStockLimit =
        prod.stock_bar !== null && prod.stock_bar !== undefined;
      const maxQty = esShot
        ? 99
        : hasStockLimit
          ? Math.max(0, stockBar)
          : Number.MAX_SAFE_INTEGER;
      const requestedQty = Number(prod.quantity ?? modalQuantities[id] ?? 1);
      if (
        !Number.isInteger(requestedQty) ||
        requestedQty < 1 ||
        requestedQty > 2147483647
      ) {
        showToast(
          "Cantidad inválida",
          "La cantidad debe ser un número entero positivo.",
        );
        return;
      }
      let qty = Math.min(requestedQty, maxQty);
      const hasCommission = Number(prod.comision ?? prod.commission ?? 0) > 0;
      const requestedHostesses = hasCommission
        ? modalHostessSelections[id] || []
        : [];
      const bottlePrice = resolverVentaProducto(prod, "botella").precioBotella;
      const maxHostesses =
        requestedHostesses.length === 0
          ? 0
          : isChampagneProduct(prod)
            ? Math.min(
                getHostessLimit(prod),
                Math.max(
                  1,
                  ...(await getSaleTiers(tierProductId)).map(
                    (tier) => tier.anfitrionas,
                  ),
                ),
              )
            : roomRequiredForSalePrice(bottlePrice)
              ? Math.min(
                  Number(prod.max_anfitrionas) > 0
                    ? Number(prod.max_anfitrionas)
                    : qty,
                  qty,
                )
              : Number(prod.max_anfitrionas) > 0
                ? Number(prod.max_anfitrionas)
                : 1;
      const hostesses = requestedHostesses.slice(0, maxHostesses);
      if (hostesses.length < requestedHostesses.length) {
        showToast(
          "Límite de anfitrionas",
          `Se asignaron como máximo ${maxHostesses} anfitrionas a este producto.`,
        );
      }
      let salePrice = Number(prod.precio ?? prod.price ?? 0);
      let saleCommission = Number(prod.comision ?? prod.commission ?? 0);
      if (
        !esShot &&
        hostesses.length > 0 &&
        (isChampagneProduct(prod) || Number(prod.max_anfitrionas) >= 2)
      ) {
        const tiers: SaleTier[] = await getSaleTiers(tierProductId);
        const tier = isChampagneProduct(prod)
          ? [...tiers]
              .reverse()
              .find((item) => item.anfitrionas <= hostesses.length)
          : tiers.find((item) => item.anfitrionas === hostesses.length);
        if (tier) {
          salePrice = tier.precio;
          saleCommission = tier.comision;
        }
      }
      const newCart = [...cartRef.current];

      const itemHostesses = hostesses.length > 0 ? hostesses : [];
      const hostessNames =
        hostesses.length > 0
          ? hostesses
              .map(
                (hostessId: string | number) =>
                  anfitrionas.find(
                    (person: any) =>
                      String(person.id_usuario || person.id) ===
                      String(hostessId),
                  )?.nick || "",
              )
              .filter(Boolean)
              .join(", ")
          : null;

      const existingItemIndex = newCart.findIndex((item) => {
        const itemId = item.id || item.id_producto;
        const currentHostesses = item.anfitrionas || [];
        const sortedCurrent = [...currentHostesses].sort().join(",");
        const sortedNew = [...itemHostesses].sort().join(",");

        return (
          itemId === id &&
          sortedCurrent === sortedNew &&
          (item.tipo_venta === "shot") === esShot &&
          Boolean(item.shot_anfitriona) === Boolean(prod?.shot_anfitriona) &&
          Number(item.precio ?? item.price) === salePrice &&
          Number(item.comision ?? item.commission) === saleCommission &&
          JSON.stringify(item.acompanamiento_botella ?? null) ===
            JSON.stringify(prod?.acompanamiento_botella ?? null) &&
          JSON.stringify(item.acompanamiento_corto ?? null) ===
            JSON.stringify(prod?.acompanamiento_corto ?? null)
        );
      });

      if (esShot) {
        const alreadyAdded =
          existingItemIndex >= 0
            ? Number(newCart[existingItemIndex].quantity || 0)
            : 0;
        qty = Math.min(qty, Math.max(0, 99 - alreadyAdded));
      } else if (hasStockLimit) {
        const presentationId = String(prod.presentacion_id || id);
        const reserved = newCart.reduce(
          (total, item) =>
            String(item.presentacion_id || item.id || item.id_producto) ===
              presentationId && item.tipo_venta !== "shot"
              ? total + Number(item.quantity || item.cantidad || 0)
              : total,
          0,
        );
        qty = Math.min(qty, Math.max(0, stockBar - reserved));
      }
      if (qty < requestedQty) {
        showToast(
          "Stock insuficiente",
          `Solo se pueden agregar ${qty} unidades disponibles.`,
        );
      }
      if (qty <= 0) return;

      if (existingItemIndex >= 0) {
        newCart[existingItemIndex].quantity = Math.min(
          newCart[existingItemIndex].quantity + qty,
          maxQty,
        );
      } else {
        newCart.push({
          ...prod,
          precio: salePrice,
          price: salePrice,
          comision: saleCommission,
          commission: saleCommission,
          tipo_venta: esShot ? ("shot" as const) : ("botella" as const),
          shot_anfitriona: esShot ? Boolean(prod?.shot_anfitriona) : false,
          quantity: Math.min(qty, maxQty),
          anfitrionas: itemHostesses,
          hostessNames: hostessNames || null,
        });
      }

      dispatch({ type: "SET_CART", payload: newCart });
      cartRef.current = newCart;
      showToast(
        "Producto Agregado",
        `Se agregó ${prod.name || prod.nombre} al carrito`,
        "success",
      );
    },
    [
      anfitrionas,
      dispatch,
      getSaleTiers,
      modalHostessSelections,
      modalQuantities,
    ],
  );

  const handleSetSaleChoice = useCallback(
    (productId: string | number, choice: SaleChoice) => {
      dispatch({
        type: "SET_SALE_CHOICE",
        productId: String(productId),
        choice,
      });
    },
    [dispatch],
  );

  const handlePressAddProduct = useCallback(
    async (item: any, choice?: SaleChoice, quantity = 1) => {
      const selectedChoice =
        choice || saleChoices[String(item.id || item.id_producto)] || "botella";
      const requestedShot =
        selectedChoice === "shot" || esCortoAnfitriona(selectedChoice);
      if (
        !requestedShot &&
        item?.stock_bar != null &&
        Number(item.stock_bar) <= 0
      ) {
        showToast(
          "Sin stock en bar",
          "Este producto ya no tiene unidades disponibles.",
        );
        return;
      }

      const id = String(item.id || item.id_producto);
      const venta = resolverVentaProducto(item, choice || saleChoices[id]);
      const producto = {
        ...item,
        tipo_venta: venta.esShot ? ("shot" as const) : ("botella" as const),
        shot_anfitriona: esCortoAnfitriona(venta.tipoVenta),
        botella_anfitriona: venta.esShot
          ? undefined
          : venta.tipoVenta !== "botella_sin_anfitriona",
        precio: venta.precio,
        price: venta.precio,
        comision: venta.comision,
        commission: venta.comision,
        quantity,
      };

      const hasComm = Number(venta.comision) > 0;
      const champagne = isChampagneProduct(item);
      const tierProductId = String(
        item.producto_id || item.id_producto || item.id,
      );
      const tiers: SaleTier[] =
        champagne && !venta.esShot ? await getSaleTiers(tierProductId) : [];

      if (
        champagne &&
        !venta.esShot &&
        faltaConfiguracionChampagne(item.max_anfitrionas, tiers)
      ) {
        showToast("Champaña sin configurar", MENSAJE_CHAMPAGNE_SIN_CONFIGURAR);
        return;
      }

      if (hasComm) {
        const explicitMax = Number(item.max_anfitrionas);
        const max = champagne
          ? Math.min(
              getHostessLimit(producto),
              Math.max(1, ...tiers.map((tier) => tier.anfitrionas)),
            )
          : roomRequiredForSalePrice(venta.precioBotella)
            ? Math.min(explicitMax > 0 ? explicitMax : quantity, quantity)
            : explicitMax > 0
              ? explicitMax
              : 1;
        if (
          modalHostessSelections[id] === undefined &&
          servicioAnfitrionas.length > 0
        ) {
          dispatch({
            type: "SET_MODAL_HOSTESSES",
            productId: id,
            hostesses: servicioAnfitrionas.slice(0, max),
          });
        }
        dispatch({
          type: "SET_HOSTESS_TARGET",
          target: {
            productId: item.id || item.id_producto,
            product: producto,
            max,
            isChampagne: champagne,
          },
        });
        return;
      }

      addProductToCart(producto);
    },
    [
      addProductToCart,
      dispatch,
      getSaleTiers,
      modalHostessSelections,
      saleChoices,
      servicioAnfitrionas,
    ],
  );

  const removeFromCart = useCallback(
    (index: number) => {
      const newCart = [...cart];
      newCart.splice(index, 1);
      dispatch({ type: "SET_CART", payload: newCart });
      cartRef.current = newCart;
    },
    [cart, dispatch],
  );

  const updateQuantity = useCallback(
    (index: number, delta: number) => {
      const newCart = [...cart];
      let newQty = Math.max(1, (newCart[index].quantity || 1) + delta);

      const esShot = newCart[index].tipo_venta === "shot";
      const stockBar = Number(newCart[index].stock_bar ?? 0);
      const hasStockLimit =
        newCart[index].stock_bar !== null &&
        newCart[index].stock_bar !== undefined;
      const presentationId = String(
        newCart[index].presentacion_id ||
          newCart[index].id ||
          newCart[index].id_producto,
      );
      const reservedElsewhere = newCart.reduce(
        (total, item, itemIndex) =>
          itemIndex !== index &&
          item.tipo_venta !== "shot" &&
          String(item.presentacion_id || item.id || item.id_producto) ===
            presentationId
            ? total + Number(item.quantity || item.cantidad || 0)
            : total,
        0,
      );
      const maxQty = esShot
        ? 99
        : hasStockLimit
          ? Math.max(0, stockBar - reservedElsewhere)
          : Number.MAX_SAFE_INTEGER;
      if (maxQty < 1 && newQty >= newCart[index].quantity) {
        showToast(
          "Sin stock en bar",
          "Este producto ya no tiene unidades disponibles.",
        );
        return;
      }
      if (newQty > maxQty)
        showToast(
          "Stock insuficiente",
          `Máximo ${maxQty} unidades disponibles.`,
        );
      newCart[index].quantity = Math.min(newQty, maxQty);
      const item = newCart[index];
      const currentHostesses = Array.isArray(item.anfitrionas)
        ? item.anfitrionas
        : [];
      if (currentHostesses.length > 0 && !isChampagneProduct(item)) {
        const bottlePrice = resolverVentaProducto(item, "botella").precioBotella;
        if (roomRequiredForSalePrice(bottlePrice)) {
          const explicitMax = Number(item.max_anfitrionas);
          const hostessLimit = Math.min(
            explicitMax > 0 ? explicitMax : newCart[index].quantity,
            newCart[index].quantity,
          );
          if (currentHostesses.length > hostessLimit) {
            item.anfitrionas = currentHostesses.slice(0, hostessLimit);
            item.hostessNames =
              item.anfitrionas
                .map(
                  (hostessId: string | number) =>
                    anfitrionas.find(
                      (person: any) =>
                        String(person.id_usuario || person.id) ===
                        String(hostessId),
                    )?.nick || "",
                )
                .filter(Boolean)
                .join(", ") || null;
            showToast(
              "Anfitrionas actualizadas",
              `Se ajustó la asignación al nuevo máximo de ${hostessLimit}.`,
              "info",
            );
          }
        }
      }
      dispatch({ type: "SET_CART", payload: newCart });
      cartRef.current = newCart;
    },
    [anfitrionas, cart, dispatch],
  );

  const handleToggleHostess = useCallback(
    (id: string) => {
      if (!hostessSelectionTarget) return;
      const productId = hostessSelectionTarget.productId;
      const currentSelected = modalHostessSelections[productId] || [];
      let newSelected: string[];

      if (currentSelected.includes(id)) {
        newSelected = currentSelected.filter((selectedId) => selectedId !== id);
      } else {
        newSelected = [...currentSelected, id];
      }

      if (servicioId)
        setServicioAnfitrionas((current) => [
          ...new Set([
            ...current.filter(
              (userId) =>
                !currentSelected.includes(userId) || newSelected.includes(userId),
            ),
            ...newSelected,
          ]),
        ]);
      dispatch({
        type: "SET_MODAL_HOSTESSES",
        productId: String(productId),
        hostesses: newSelected,
      });
    },
    [
      dispatch,
      hostessSelectionTarget,
      modalHostessSelections,
      servicioId,
      setServicioAnfitrionas,
    ],
  );

  return {
    handleOpenCategory,
    addProductToCart,
    handleSetSaleChoice,
    handlePressAddProduct,
    saleChoices,
    removeFromCart,
    updateQuantity,
    handleToggleHostess,
  };
}