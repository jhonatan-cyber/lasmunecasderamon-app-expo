import {
  guardarConfiguraciones,
  kioskService,
  obtenerConfiguracionesRaw,
} from '@/services';
import { httpDetailsOf } from '@/api/errors';
import {
  normalizarVentana,
  VENTANA_ASISTENCIA_DEFECTO,
  ventanaValida,
  type VentanaAsistencia,
} from '@/features/asistencia/utils/asistenciaConfig';
import logger from '@/utils/logger';
import { useCallback, useEffect, useState } from 'react';
import type { PantallaAsistencia } from '@/features/asistencia/types/asistencia';

const CONFIG_CATEGORY = 'asistencia';

export function useConfiguracionAsistencia() {
  const [ventana, setVentana] = useState<VentanaAsistencia>(VENTANA_ASISTENCIA_DEFECTO);
  const [guardada, setGuardada] = useState<VentanaAsistencia>(VENTANA_ASISTENCIA_DEFECTO);
  const [loadingVentana, setLoadingVentana] = useState(true);
  const [saving, setSaving] = useState(false);

  const [pantallas, setPantallas] = useState<PantallaAsistencia[]>([]);
  const [loadingPantallas, setLoadingPantallas] = useState(true);
  const [allowed, setAllowed] = useState(true);
  const [errorPantallas, setErrorPantallas] = useState('');
  const [revocando, setRevocando] = useState<string | null>(null);
  const [activando, setActivando] = useState(false);

  const cargarVentana = useCallback(async () => {
    setLoadingVentana(true);
    try {
      const res = await obtenerConfiguracionesRaw<
        Record<string, Record<string, unknown>>
      >();
      const grupo = res?.data?.[CONFIG_CATEGORY];
      const siguiente = normalizarVentana(grupo);
      setVentana(siguiente);
      setGuardada(siguiente);
    } catch (error) {
      logger.captureException(error, { context: 'useConfiguracionAsistencia:ventana' });
    } finally {
      setLoadingVentana(false);
    }
  }, []);

  const cargarPantallas = useCallback(async () => {
    setLoadingPantallas(true);
    setErrorPantallas('');
    try {
      const res = await kioskService.devices<PantallaAsistencia[]>();
      if (!res?.success || !Array.isArray(res.data)) {
        throw new Error('No se pudieron cargar las pantallas.');
      }
      setPantallas(res.data);
      setAllowed(true);
    } catch (error) {
      const status = httpDetailsOf(error)?.status;
      if (status === 401 || status === 403) {
        setAllowed(false);
      } else {
        setErrorPantallas(error instanceof Error ? error.message : 'Error de conexión.');
      }
    } finally {
      setLoadingPantallas(false);
    }
  }, []);

  useEffect(() => {
    void cargarVentana();
    void cargarPantallas();
  }, [cargarVentana, cargarPantallas]);

  const guardarVentana = useCallback(async (): Promise<boolean> => {
    if (!ventanaValida(ventana)) return false;

    setSaving(true);
    try {
      const configs = [
        { clave: 'asistencia_hora_inicio', valor: String(ventana.asistencia_hora_inicio) },
        { clave: 'asistencia_minuto_inicio', valor: String(ventana.asistencia_minuto_inicio) },
        { clave: 'asistencia_hora_fin', valor: String(ventana.asistencia_hora_fin) },
        { clave: 'asistencia_minuto_fin', valor: String(ventana.asistencia_minuto_fin) },
      ];

      const res = await guardarConfiguraciones(configs);
      if (res?.success === false) return false;

      setGuardada({ ...ventana });
      return true;
    } catch (error) {
      logger.captureException(error, { context: 'useConfiguracionAsistencia:guardar' });
      return false;
    } finally {
      setSaving(false);
    }
  }, [ventana]);

  const activarPantalla = useCallback(
    async (nombre: string): Promise<boolean> => {
      setActivando(true);
      try {
        const res = await kioskService.activate(nombre);
        if (res?.success === false) return false;

        await cargarPantallas();
        return true;
      } catch (error) {
        logger.captureException(error, { context: 'useConfiguracionAsistencia:activar' });
        return false;
      } finally {
        setActivando(false);
      }
    },
    [cargarPantallas],
  );

  const revocarPantalla = useCallback(
    async (id: string): Promise<boolean> => {
      setRevocando(id);
      try {
        const res = await kioskService.revoke(id);
        if (res?.success === false) return false;

        await cargarPantallas();
        return true;
      } catch (error) {
        logger.captureException(error, { context: 'useConfiguracionAsistencia:revocar' });
        return false;
      } finally {
        setRevocando(null);
      }
    },
    [cargarPantallas],
  );

  const sucio = (Object.keys(ventana) as (keyof VentanaAsistencia)[]).some(
    (clave) => ventana[clave] !== guardada[clave],
  );

  return {
    ventana,
    setVentana,
    guardada,
    sucio,
    valida: ventanaValida(ventana),
    loadingVentana,
    saving,
    guardarVentana,
    pantallas,
    loadingPantallas,
    allowed,
    errorPantallas,
    revocando,
    activando,
    cargarPantallas,
    activarPantalla,
    revocarPantalla,
  };
}
