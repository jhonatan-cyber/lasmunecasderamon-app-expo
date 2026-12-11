import { productsService } from "@/services";
import logger from "@/utils/logger";
import type { Habitacion, Anfitriona, Cliente, Producto, Categoria, CartItem } from "@lasmunecasderamon/types";
import { showToast, isChampagneProduct, getHostessLimit, buildCommissionPreview, buildConsumptionsPayload, isExpensiveDrink, setExpensiveDrinkThreshold, setSaleServiceLevels, isSimpleSaleProduct, roomRequiredForSalePrice, getCardSplit, setCardSplit, getIvaDecimal, getIvaPercent, setIvaRate, MENSAJE_CHAMPAGNE_SIN_CONFIGURAR, faltaConfiguracionChampagne } from "./cuentaUtils";

export { showToast, isChampagneProduct, getHostessLimit, buildCommissionPreview, buildConsumptionsPayload, isExpensiveDrink, setExpensiveDrinkThreshold, setSaleServiceLevels, isSimpleSaleProduct, roomRequiredForSalePrice, getCardSplit, setCardSplit, getIvaDecimal, getIvaPercent, setIvaRate, MENSAJE_CHAMPAGNE_SIN_CONFIGURAR, faltaConfiguracionChampagne };
export type { CuentaUpdateDetalle, CuentaUpdatePayload } from "./cuentaUtils";

export const getChampagneLimit = getHostessLimit;

interface ApiListResponse<T> {
  success: boolean;
  data: T[];
}

export const normalizeRoom = (room: Record<string, unknown>): Habitacion => ({
  id: (room.id_habitacion ?? room.id ?? 0) as number | string,
  id_habitacion: room.id_habitacion as number | string | undefined,
  nombre: (room.nombre ?? room.name ?? `Habitación ${room.id_habitacion ?? room.id ?? ""}`) as string,
  precio: Number(room.precio ?? room.price ?? 0),
  tiempo: Number(room.tiempo ?? room.time ?? 0),
  estado: Number(room.estado ?? room.status ?? 0),
  comision_anfitriona: Number(room.comision_anfitriona ?? 0),
});

export const normalizeClients = (clientsRes: unknown): Cliente[] => {
  if (Array.isArray(clientsRes)) return clientsRes as Cliente[];
  const res = clientsRes as Partial<ApiListResponse<Cliente>> | undefined;
  if (res?.success) return (res.data || []) as Cliente[];
  return [];
};

const toEstadoServicio = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
};

export const normalizeAnfitriona = (hostess: Record<string, unknown>): Anfitriona => {
  const rawId = hostess.id_usuario ?? hostess.id ?? 0;
  return {
    id: rawId as number | string,
    id_usuario: hostess.id_usuario as number | string | undefined,
    nick: (hostess.nick ?? hostess.nombre ?? hostess.name ?? `Anfitriona ${rawId}`) as string,
    nombre: hostess.nombre as string | undefined,
    name: hostess.name as string | undefined,
    foto: hostess.foto as string | undefined,
    estado_servicio: toEstadoServicio(hostess.estado_servicio ?? hostess.status),
    status: toEstadoServicio(hostess.status ?? hostess.estado_servicio),
  };
};

export const normalizeAnfitrionas = (res: unknown): Anfitriona[] => {
  if (Array.isArray(res)) return (res as any[]).map(normalizeAnfitriona);
  const r = res as Partial<ApiListResponse<Anfitriona>> | undefined;
  return r?.success ? (r.data || []).map(h => normalizeAnfitriona(h as any)) : [];
};

export const deduplicate = <T>(arr: T[], idKey: string): T[] => {
  const seen = new Set<string>();
  return arr.filter((item) => {
    const record = item as Record<string, unknown>;
    const id = String(record[idKey] || record.id || "");
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

export const mapForSaleProduct = (raw: any) => {
  const presentacionId = String(raw?.presentacion_id ?? "");
  const productoId = String(raw?.producto_id ?? raw?.id_producto ?? "");
  const nombre = [String(raw?.producto_nombre ?? ""), String(raw?.presentacion_nombre ?? "")]
    .filter(Boolean)
    .join(" ")
    .trim();
  const precio = Number(raw?.precio_venta ?? 0);
  const comision = isSimpleSaleProduct(precio) ? 0 : Number(raw?.comision ?? 0);
  return {
    ...raw,
    id: presentacionId,
    presentacion_id: presentacionId,
    producto_id: productoId,
    id_producto: productoId,
    nombre,
    name: nombre,
    precio,
    price: precio,
    comision,
    commission: comision,
    categoria: raw?.categoria_nombre || "",
    stock_bar: Number(raw?.stock_bar ?? 0),
    tipo_venta: "botella" as const,
  };
};

export const filterForSaleProducts = (products: any[]): any[] =>
  (Array.isArray(products) ? products : []).filter(
    product => Number(product?.stock_bar ?? 0) > 0,
  );

export const formatBotellaAbierta = (
  mlAbierta: number | null | undefined,
  mlShot: number | null | undefined,
  globalShotMl: number,
): string | null => {
  const ml = Number(mlAbierta ?? 0);
  if (!(ml > 0)) return null;
  const mlPorShot = Number(mlShot ?? 0) > 0 ? Number(mlShot) : Number(globalShotMl ?? 0);
  return mlPorShot > 0
    ? `Botella abierta: ${ml} ml · ≈${Math.floor(ml / mlPorShot)} shots`
    : `Botella abierta: ${ml} ml`;
};

export const openCategory = async (
  cat: Categoria,
  dispatch: React.Dispatch<any>,
  options?: { forSale?: boolean },
) => {
  dispatch({ type: "SET_MODAL_LOADING", payload: true });
  dispatch({ type: "SET_MODAL_VISIBLE", modal: "category", visible: true });
  try {
    const res = await productsService.byCategory<any>(
      cat.id,
      !!options?.forSale,
    );
    if (res.success) {
      const data = (res.data as any[]) || [];
      const products = options?.forSale
        ? filterForSaleProducts(data).map(mapForSaleProduct)
        : data;
      dispatch({
        type: "OPEN_CATEGORY_MODAL",
        category: cat,
        products,
      });
    } else {
      showToast("Error", "No se pudieron cargar los productos");
    }
  } catch (error) {
    logger.fetchError(error, {
      context: "CartUtils:handleOpenCategory",
    });
  } finally {
    dispatch({ type: "SET_MODAL_LOADING", payload: false });
  }
};

export const addProductToCartUtils = (
  prod: Producto,
  cart: CartItem[],
  modalQuantities: Record<string | number, number>,
  modalHostessSelections: Record<string | number, (string | number)[]>,
  anfitrionas: Anfitriona[],
  dispatch: React.Dispatch<any>,
) => {
  const id = prod.id || prod.id_producto;
  const totalQty = id ? (modalQuantities[id] || 1) : 1;
  const selectedHostesses = id ? (modalHostessSelections[id] || []) : [];

  const price = prod.precio ?? prod.price ?? 0;
  const comm = prod.comision ?? prod.commission ?? 0;

  const newCart = [...cart];

  const hostessNames =
    selectedHostesses.length > 0
      ? selectedHostesses
          .map(
            (hId: string | number) =>
              anfitrionas.find(
                (a) => String(a.id_usuario || a.id) === String(hId),
              )?.nick || "",
          )
          .filter(Boolean)
          .join(", ")
      : null;

  const existingItemIndex = newCart.findIndex((item) => {
    const itemId = item.id_producto || item.id;
    const currentH = item.selectedHostesses || [];
    const sortedCurrent = [...currentH].sort().join(",");
    const sortedNew = [...selectedHostesses].sort().join(",");
    return itemId === id && sortedCurrent === sortedNew;
  });

  if (existingItemIndex >= 0) {
    newCart[existingItemIndex].cantidad += totalQty;
    newCart[existingItemIndex].subtotal =
      price * newCart[existingItemIndex].cantidad;
  } else {
    newCart.push({
      id_producto: id ?? "",
      nombre: prod.nombre || prod.name || "Producto",
      precio: price,
      comision: comm,
      cantidad: totalQty,
      subtotal: price * totalQty,
      selectedHostesses: selectedHostesses.map(h => Number(h)),
      hostessNames: hostessNames || null,
      isChampagne: isChampagneProduct(prod),
    });
  }

  dispatch({ type: "SET_CART", payload: newCart });
  showToast(
    "Agregado",
    `${prod.nombre || prod.name} sumado a la cuenta`,
    "success",
  );
};
