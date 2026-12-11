import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  colacionesService,
  type ColacionProducto,
  type ColacionRegistro,
  type ReglaColacionResponse,
} from '@/services/colaciones';
import { usersService } from '@/services';
import { useCajaAbierta } from '@/hooks/useCajaAbierta';
import type { CajaAbiertaInfo } from '@/store/cajaAbiertaStore';

export interface LimpioTrabajador {
  id: string;
  name: string;
  lastName: string;
  nick?: string;
  role?: string;
  roleId?: string;
}

function parseTrabajador(data: any[]): LimpioTrabajador[] {
  return Array.isArray(data)
    ? data
        .filter(
          (u) =>
            u &&
            u.id &&
            u.name &&
            String(u.status ?? u.estado ?? 1) === '1' &&
            (u.role ?? '').toString().toLowerCase() !== 'administrador' &&
            (u.lastName ?? u.apellido ?? '').toString().trim().length > 0
        )
        .map((u) => ({
          id: String(u.id),
          name: String(u.name),
          lastName: String(u.lastName ?? u.apellido ?? ''),
          nick: u.nick ? String(u.nick) : undefined,
          role: u.role ? String(u.role) : undefined,
          roleId: u.rol_id != null ? String(u.rol_id) : undefined,
        }))
    : [];
}

export function useColacionesData() {
  const { cajaAbierta, cajaInfo } = useCajaAbierta();

  const [rule, setRule] = useState<ReglaColacionResponse | null>(null);
  const [ruleLoading, setRuleLoading] = useState(true);
  const [ruleError, setRuleError] = useState<string | null>(null);

  const [productos, setProductos] = useState<ColacionProducto[]>([]);
  const [productosLoading, setProductosLoading] = useState(false);
  const [productosError, setProductosError] = useState<string | null>(null);

  const [analcoholicas, setAnalcoholicas] = useState<ColacionProducto[]>([]);
  const [analcoholicasLoading, setAnalcoholicasLoading] = useState(false);
  const [analcoholicasError, setAnalcoholicasError] = useState<string | null>(null);

  const [trabajadores, setTrabajadores] = useState<LimpioTrabajador[]>([]);
  const [trabajadoresLoading, setTrabajadoresLoading] = useState(false);
  const [trabajadoresError, setTrabajadoresError] = useState<string | null>(null);

  const [registros, setRegistros] = useState<ColacionRegistro[]>([]);
  const [registrosLoading, setRegistrosLoading] = useState(true);
  const [registrosError, setRegistrosError] = useState<string | null>(null);

  const cargarReglas = useCallback(
    async (signal?: AbortSignal): Promise<ReglaColacionResponse | null> => {
      try {
        setRuleLoading(true);
        const res = await colacionesService.regla(signal);
        if (!res.success || !res.data) {
          throw new Error(res.message || res.error || 'No se pudo cargar la regla de colaciones');
        }
        setRule(res.data);
        setRuleError(null);
        return res.data;
      } catch (err) {
        setRuleError(err instanceof Error ? err.message : 'Error desconocido');
        return null;
      } finally {
        setRuleLoading(false);
      }
    },
    []
  );

  const cargarCatalogos = useCallback(
    async (regla: ReglaColacionResponse, signal?: AbortSignal) => {
      try {
        setProductosLoading(true);
        setAnalcoholicasLoading(true);
        const [pr, ar] = await Promise.all([
          colacionesService.catalogo(regla, 'productos', signal),
          colacionesService.catalogo(regla, 'analcoholicas', signal),
        ]);
        if (!pr.success || !ar.success) {
          if (!pr.success) setProductosError(pr.message || pr.error || 'No se pudo cargar el catálogo');
          if (!ar.success) setAnalcoholicasError(ar.message || ar.error || 'No se pudo cargar el catálogo');
          return;
        }
        setProductos(Array.isArray(pr.data) ? pr.data : []);
        setAnalcoholicas(Array.isArray(ar.data) ? ar.data : []);
        setProductosError(null);
        setAnalcoholicasError(null);
      } catch (err) {
        const mensaje =
          err instanceof Error ? err.message : 'No se pudo cargar el catálogo de colaciones';
        setProductosError(mensaje);
        setAnalcoholicasError(mensaje);
      } finally {
        setProductosLoading(false);
        setAnalcoholicasLoading(false);
      }
    },
    []
  );

  const cargarTrabajadores = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setTrabajadoresLoading(true);
        const res = await usersService.list('status=active&limit=500', signal);
        if (!res.success || !res.data) {
          throw new Error(res.message || res.error || 'No se pudo cargar el personal');
        }
        setTrabajadores(parseTrabajador(res.data as any[]));
        setTrabajadoresError(null);
      } catch (err) {
        setTrabajadoresError(err instanceof Error ? err.message : 'Error desconocido');
      } finally {
        setTrabajadoresLoading(false);
      }
    },
    []
  );

  const cargarRegistros = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setRegistrosLoading(true);
        const params: { caja_id?: string } = {};
        const caja = cajaInfo as CajaAbiertaInfo | undefined;
        if (caja?.id_caja) {
          params.caja_id = String(caja.id_caja);
        }
        const res = await colacionesService.listar(params, signal);
        if (!res.success || !res.data) {
          throw new Error(res.message || res.error || 'No se pudieron cargar las colaciones del turno');
        }
        setRegistros(Array.isArray(res.data) ? res.data : []);
        setRegistrosError(null);
      } catch (err) {
        setRegistrosError(err instanceof Error ? err.message : 'Error desconocido');
      } finally {
        setRegistrosLoading(false);
      }
    },
    [cajaInfo]
  );

  const recargar = useCallback(
    async (signal?: AbortSignal) => {
      await Promise.all([
        cargarTrabajadores(signal),
        cargarRegistros(signal),
        (async () => {
          const regla = await cargarReglas(signal);
          if (regla) await cargarCatalogos(regla, signal);
        })(),
      ]);
    },
    [cargarReglas, cargarCatalogos, cargarTrabajadores, cargarRegistros]
  );

  useFocusEffect(useCallback(() => {
    void recargar();
    return () => {};
  }, [recargar]));

  return {
    cajaAbierta,
    cajaInfo,
    rule,
    ruleLoading,
    ruleError,
    productos,
    productosLoading,
    productosError,
    analcoholicas,
    analcoholicasLoading,
    analcoholicasError,
    trabajadores,
    trabajadoresLoading,
    trabajadoresError,
    registros,
    registrosLoading,
    registrosError,
    cargarReglas,
    cargarCatalogos,
    cargarTrabajadores,
    cargarRegistros,
    recargar,
  };
}