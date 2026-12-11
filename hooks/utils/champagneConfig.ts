import { productsService } from "@/services";
import logger from "@/utils/logger";
import {
  MENSAJE_CHAMPAGNE_SIN_CONFIGURAR,
  faltaConfiguracionChampagne,
  isChampagneProduct,
  showToast,
} from "./cuentaUtils";

export interface ChampagneTierRow {
  anfitrionas: number;
  precio: number;
  comision: number;
}

export async function fetchChampagneTiers(
  productoId: string,
): Promise<ChampagneTierRow[]> {
  try {
    const response = await productsService.tiers<any[]>(productoId);
    if (!response.success || !Array.isArray(response.data)) return [];
    return response.data
      .map((tier: any) => ({
        anfitrionas: Number(tier.anfitrionas),
        precio: Number(tier.precio),
        comision: Number(tier.comision),
      }))
      .filter(
        (tier) =>
          tier.anfitrionas > 0 && tier.precio >= 0 && tier.comision >= 0,
      )
      .sort((a, b) => a.anfitrionas - b.anfitrionas);
  } catch (error) {
    logger.fetchError(error, { context: "Cuenta:fetchChampagneTiers" });
    return [];
  }
}

export async function bloqueaChampanaSinConfigurar(
  prod: any,
): Promise<boolean> {
  if (!prod || prod.tipo_venta === "shot" || !isChampagneProduct(prod))
    return false;
  const productoId = String(
    prod.producto_id || prod.id_producto || prod.id || "",
  );
  if (!productoId || Number(prod.max_anfitrionas) > 0) return false;
  const tiers = await fetchChampagneTiers(productoId);
  if (!faltaConfiguracionChampagne(prod.max_anfitrionas, tiers)) return false;
  showToast("Champaña sin configurar", MENSAJE_CHAMPAGNE_SIN_CONFIGURAR);
  return true;
}
