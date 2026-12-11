import { useEffect, useState } from "react";
import { clientesService } from "@/services";
import type { Cliente } from "@lasmunecasderamon/types";
import type { SolicitudItem } from "@/features/solicitudes/types/solicitudesTypes";

interface UseSolicitudesServiceModalParams {
  setSelectedClient: (cliente: Cliente | null) => void;
}

export function useSolicitudesServiceModal({
  setSelectedClient,
}: UseSolicitudesServiceModalParams) {
  const [serviceModalVisible, setServiceModalVisible] = useState(false);
  const [selectedService, setSelectedService] = useState<SolicitudItem | null>(
    null,
  );
  const [loadingClient, setLoadingClient] = useState(false);

  useEffect(() => {
    if (!serviceModalVisible || !selectedService) return;
    const cId = selectedService.cliente_id || selectedService.id_cliente;
    if (!cId) {
      const t = setTimeout(() => setSelectedClient(null), 0);
      return () => clearTimeout(t);
    }

    const ac = new AbortController();
    const t = setTimeout(() => {
      setLoadingClient(true);
      clientesService
        .get<Cliente>(cId, ac.signal)
        .then((res) => {
          if (res.success) setSelectedClient(res.data);
        })
        .catch((err) => {
          if (err?.name === "AbortError") return;
          setSelectedClient(null);
        })
        .finally(() => setLoadingClient(false));
    }, 0);

    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [selectedService, serviceModalVisible, setSelectedClient]);

  return {
    serviceModalVisible,
    selectedService,
    loadingClient,
    setServiceModalVisible,
    setSelectedService,
    setLoadingClient,
  };
}
