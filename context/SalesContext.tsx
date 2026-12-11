import { ventasService } from "@/services";
import { REALTIME_EVENT_NAMES, shouldRefreshSalesFromSse } from "@/utils/realtime";
import { useAuthStore } from "@/store/authStore";
import { useQuery } from "@tanstack/react-query";
import React, { createContext, useCallback, useContext, useMemo } from "react";
import { useDebouncedEventListener } from "@/hooks/useDebouncedEventListener";
import { MetodoPago } from "../types/api";

export interface Venta {
  id?: string;
  id_venta: string;
  codigo: string;
  cliente_nombre: string;
  habitacion_nombre: string;
  habitacion_id: string;
  total: number;
  estado: number;
  metodo_pago: MetodoPago;
  created_at: string;
}

interface SalesContextType {
  ventas: Venta[];
  loading: boolean;
  refreshVentas: () => Promise<void>;
}

const SalesContext = createContext<SalesContextType | undefined>(undefined);

interface SalesActionsContextType {
  refreshVentas: () => Promise<void>;
}

const SalesActionsContext = createContext<SalesActionsContextType | undefined>(undefined);

export const SalesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {

  const userId = useAuthStore((state) => state.user?.id);
  const {
    data: ventas = [],
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: ["sales"],
    queryFn: async () => {
      try {
        const data = await ventasService.list<Venta[]>("limit=50");

if (!data.success || !Array.isArray(data.data)) {
          return [];
        }
        return data.data;
      } catch {

return [];
      }
    },
    staleTime: 1000 * 60 * 2,
    enabled: userId != null,
  });

  const refreshVentas = useCallback(async () => {
    await refetch();
  }, [refetch]);

useDebouncedEventListener(REALTIME_EVENT_NAMES.sseEvent, (payload: { type?: string; data?: Venta }) => {
    if (!shouldRefreshSalesFromSse((payload as { type?: string })?.type)) {
      return;
    }
    void refetch();
  }, 500);

  const dataValue = useMemo(
    () => ({ ventas, loading }),
    [ventas, loading],
  );
  const actionsValue = useMemo(
    () => ({ refreshVentas }),
    [refreshVentas],
  );

  return (
    <SalesActionsContext.Provider value={actionsValue}>
      <SalesContext.Provider
        value={{ ...dataValue, refreshVentas: actionsValue.refreshVentas }}
      >
        {children}
      </SalesContext.Provider>
    </SalesActionsContext.Provider>
  );
};

export const useSales = () => {
  const context = useContext(SalesContext);
  if (context === undefined) {
    throw new Error("useSales must be used within a SalesProvider");
  }
  return context;
};

export const useSalesActions = () => {
  const context = useContext(SalesActionsContext);
  if (context === undefined) {
    throw new Error("useSalesActions must be used within a SalesProvider");
  }
  return context;
};
