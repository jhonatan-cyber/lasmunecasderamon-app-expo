import { ventasService } from '@/services';
import type { VentaDetail } from '@/types/ventas';
import { getMirror, MIRROR_KEYS, MIRROR_MAX_AGE_MS } from '@/services/mirror';

export async function fetchVentaDetailWithMirror(
  id: number | string,
): Promise<VentaDetail> {
  const result = await getMirror().readThroughDetailed<VentaDetail>(
    MIRROR_KEYS.saleDetail(id),
    async () => {
      const res = await ventasService.getById(id);
      if (!res?.success || !res.data) {
        throw new Error(
          res?.message || 'No se pudo obtener el detalle de la venta',
        );
      }
      return res.data;
    },
    { maxAgeMs: MIRROR_MAX_AGE_MS.dinero },
  );
  return result.data;
}
