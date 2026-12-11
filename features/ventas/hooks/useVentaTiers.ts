import { useCallback, useRef } from 'react';
import { productsService } from '@/services';
import logger from '@/utils/logger';
import type { SaleTier } from '@/features/ventas/types/saleTier';

export function useVentaTiers() {
  const saleTiersCache = useRef<Map<string, SaleTier[]>>(new Map());

  const getSaleTiers = useCallback(
    async (productId: string): Promise<SaleTier[]> => {
      const cached = saleTiersCache.current.get(productId);
      if (cached) return cached;
      try {
        const response = await productsService.tiers(
          productId,
        );
        const tiers: SaleTier[] =
          (response as any)?.success && Array.isArray((response as any).data)
            ? (response as any).data
                .map((tier: any) => ({
                  anfitrionas: Number(tier.anfitrionas),
                  precio: Number(tier.precio),
                  comision: Number(tier.comision),
                }))
                .filter(
                  (tier: SaleTier) =>
                    tier.anfitrionas > 0 &&
                    tier.precio >= 0 &&
                    tier.comision >= 0,
                )
                .sort((a: SaleTier, b: SaleTier) => a.anfitrionas - b.anfitrionas)
            : [];
        saleTiersCache.current.set(productId, tiers);
        return tiers;
      } catch (error) {
        logger.fetchError(error, { context: 'NuevaVenta:getSaleTiers' });
        return [];
      }
    },
    [],
  );

  return { getSaleTiers };
}
