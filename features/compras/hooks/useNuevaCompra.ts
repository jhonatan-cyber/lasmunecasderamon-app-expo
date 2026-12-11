import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import {
  SIN_CATEGORIA,
  construirLinea,
  type CampoFecha,
  type CampoLinea,
  type LineaCompra,
  type MetodoPago,
  type Paso,
} from '@/features/compras/types/nueva-compra';
import {
  comprasService,
  type CompraCatalogItem,
  type CompraDetalleCreate,
} from '@/services/compras';
import { esFechaISO, hoyISO, vencimientoCalculado } from '@/utils/date';
import { formatThousands, safeNumber } from '@/utils/format';
import { showToast } from '@/utils/toast-lazy';

export function useNuevaCompra() {
  const router = useRouter();
  const params = useLocalSearchParams<{ preset?: string | string[] }>();

  const [catalog, setCatalog] = useState<CompraCatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [paso, setPaso] = useState<Paso>(1);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaSel, setCategoriaSel] = useState<string | null>(null);

  const [lineas, setLineas] = useState<LineaCompra[]>([]);
  const [proveedor, setProveedor] = useState('');
  const [telefono, setTelefono] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('efectivo');
  const [guardando, setGuardando] = useState(false);
  const [descartarVisible, setDescartarVisible] = useState(false);
  const [fechaPicker, setFechaPicker] = useState<{
    id: string;
    campo: CampoFecha;
  } | null>(null);

  const presetAplicado = useRef(false);

const aplicarPreset = useCallback(
    (items: CompraCatalogItem[]) => {
      if (presetAplicado.current) return;
      const raw = Array.isArray(params.preset) ? params.preset[0] : params.preset;
      presetAplicado.current = true;
      if (!raw) return;
      let presets: { presentacion_id: string; cantidad: number }[] = [];
      try {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          presets = parsed
            .map(item => (item ?? {}) as { presentacion_id?: unknown; cantidad?: unknown })
            .filter(item => item.presentacion_id != null)
            .map(item => ({
              presentacion_id: String(item.presentacion_id),
              cantidad: Number(item.cantidad) || 1,
            }));
        }
      } catch {
        presets = [];
      }
      const nuevas = presets.flatMap(preset => {
        const item = items.find(entry => entry.id === preset.presentacion_id);
        return item ? [construirLinea(item, preset.cantidad)] : [];
      });
      if (nuevas.length > 0) {
        setLineas(nuevas);
        setPaso(2);
      }
    },
    [params.preset],
  );

  const fetchCatalog = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setCatalogError('');
        const res = await comprasService.catalog(signal);
        if (signal?.aborted) return;
        if (!res.success) throw new Error(res.message || 'No se pudo cargar el catálogo');
        const items = Array.isArray(res.data) ? res.data : [];
        setCatalog(items);
        aplicarPreset(items);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setCatalogError(err instanceof Error ? err.message : 'Error de conexión');
      } finally {
        if (!signal?.aborted) setLoadingCatalog(false);
      }
    },
    [aplicarPreset],
  );

  useFocusEffect(
    useCallback(() => {
      const ac = new AbortController();
      fetchCatalog(ac.signal);
      return () => ac.abort();
    }, [fetchCatalog]),
  );

const recargarCatalogo = useCallback(() => {
    setLoadingCatalog(true);
    fetchCatalog();
  }, [fetchCatalog]);

  const categorias = useMemo(() => {
    const set = new Map<string, number>();
    for (const item of catalog) {
      const nombre = item.categoria_nombre?.trim() || SIN_CATEGORIA;
      set.set(nombre, (set.get(nombre) ?? 0) + 1);
    }
    return [...set.entries()]
      .map(([nombre, total]) => ({ nombre, total }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [catalog]);

const categoriasFiltradas = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    if (!term) return categorias;
    return categorias.filter(c => c.nombre.toLowerCase().includes(term));
  }, [categorias, busqueda]);

  const filtrados = useMemo(() => {
    if (!categoriaSel) return [];
    const term = busqueda.trim().toLowerCase();
    const deCategoria = catalog.filter(
      item => (item.categoria_nombre?.trim() || SIN_CATEGORIA) === categoriaSel,
    );
    if (!term) return deCategoria;
    return deCategoria.filter(
      item =>
        item.producto_nombre.toLowerCase().includes(term) ||
        item.nombre.toLowerCase().includes(term) ||
        (item.codigo_barras || '').toLowerCase().includes(term),
    );
  }, [catalog, busqueda, categoriaSel]);

  const mostrandoProductos = categoriaSel !== null;

  const total = useMemo(
    () => lineas.reduce((acc, l) => acc + safeNumber(l.cantidad) * safeNumber(l.precio_compra), 0),
    [lineas],
  );
  const unidades = useMemo(
    () => lineas.reduce((acc, l) => acc + safeNumber(l.cantidad), 0),
    [lineas],
  );

  const seleccionados = useMemo(
    () => new Set(lineas.map(l => l.presentacion_id)),
    [lineas],
  );

  const agregarItem = useCallback((item: CompraCatalogItem) => {
    setLineas(prev => {
      if (prev.some(l => l.presentacion_id === item.id)) return prev;
      return [...prev, construirLinea(item, 1)];
    });
  }, []);

  const quitarItem = useCallback((presentacionId: string) => {
    setLineas(prev => prev.filter(l => l.presentacion_id !== presentacionId));
  }, []);

  const ajustarCantidad = useCallback((presentacionId: string, delta: number) => {
    setLineas(prev =>
      prev.map(l =>
        l.presentacion_id === presentacionId
          ? {
              ...l,
              cantidad: formatThousands(
                String(Math.min(1000, Math.max(1, safeNumber(l.cantidad) + delta))),
              ),
            }
          : l,
      ),
    );
  }, []);

  const setCampoLinea = useCallback(
    (presentacionId: string, campo: CampoLinea, valor: string) => {
      setLineas(prev =>
        prev.map(l => {
          if (l.presentacion_id !== presentacionId) return l;
          if (campo === 'cantidad' || campo === 'precio_compra') {
            return { ...l, [campo]: formatThousands(valor) };
          }
          if (campo === 'duracion_meses') {
            const siguiente = { ...l, duracion_meses: valor.replace(/\D/g, '') };
            const calculado = vencimientoCalculado(siguiente.fecha_elaboracion, siguiente.duracion_meses);
            if (calculado) siguiente.fecha_vencimiento = calculado;
            return siguiente;
          }
          if (campo === 'fecha_elaboracion') {
            const siguiente = { ...l, fecha_elaboracion: valor };
            const calculado = vencimientoCalculado(valor, siguiente.duracion_meses);
            if (calculado) siguiente.fecha_vencimiento = calculado;
            return siguiente;
          }
          return { ...l, fecha_vencimiento: valor };
        }),
      );
    },
    [],
  );

  const abrirFecha = useCallback((id: string, campo: CampoFecha) => {
    setFechaPicker({ id, campo });
  }, []);

  const cerrarFecha = useCallback(() => setFechaPicker(null), []);

  const seleccionarFecha = useCallback(
    (iso: string) => {
      if (!fechaPicker) return;
      setCampoLinea(fechaPicker.id, fechaPicker.campo, iso);
      setFechaPicker(null);
    },
    [fechaPicker, setCampoLinea],
  );

const lineaEnPicker = useMemo(
    () => (fechaPicker ? lineas.find(l => l.presentacion_id === fechaPicker.id) : undefined),
    [fechaPicker, lineas],
  );

  const irACategorias = useCallback(() => {
    setBusqueda('');
    setCategoriaSel(null);
  }, []);

  const handleBack = useCallback(() => {
    if (paso > 1) {
      setPaso(prev => (prev === 3 ? 2 : 1));
      return;
    }
    if (lineas.length > 0) {
      setDescartarVisible(true);
      return;
    }
    router.back();
  }, [paso, lineas.length, router]);

  const construirDetalles = useCallback((): CompraDetalleCreate[] | null => {
    const hoy = hoyISO();
    const detalles = lineas.map(l => ({
      producto_id: l.producto_id,
      presentacion_id: l.presentacion_id,
      cantidad: safeNumber(l.cantidad),
      precio_compra: safeNumber(l.precio_compra),
      fecha_elaboracion: l.fecha_elaboracion || null,
      duracion_meses: l.duracion_meses ? Number(l.duracion_meses) : null,
      fecha_vencimiento: l.fecha_vencimiento || null,
    }));
    for (let i = 0; i < detalles.length; i += 1) {
      const d = detalles[i];
      const nombre = lineas[i]?.producto_nombre ?? 'el producto';
      if (!Number.isInteger(d.cantidad) || d.cantidad < 1 || d.cantidad > 1000) {
        showToast({ type: 'error', text1: 'Cantidad inválida', text2: 'Revisa las cantidades (1 a 1000).' });
        return null;
      }
      if (!Number.isInteger(d.precio_compra) || d.precio_compra < 0) {
        showToast({ type: 'error', text1: 'Precio inválido', text2: 'Revisa los precios unitarios.' });
        return null;
      }

if (d.fecha_elaboracion && !esFechaISO(d.fecha_elaboracion)) {
        showToast({
          type: 'error',
          text1: 'Elaboración inválida',
          text2: `${nombre}: usa el formato AAAA-MM-DD.`,
        });
        return null;
      }
      if (!d.fecha_vencimiento) {
        showToast({
          type: 'error',
          text1: 'Falta la fecha de vencimiento',
          text2: `${nombre}: indica el vencimiento o su elaboración y duración.`,
        });
        return null;
      }
      if (!esFechaISO(d.fecha_vencimiento)) {
        showToast({
          type: 'error',
          text1: 'Vencimiento inválido',
          text2: `${nombre}: usa el formato AAAA-MM-DD.`,
        });
        return null;
      }
      if (d.fecha_elaboracion && d.fecha_elaboracion > hoy) {
        showToast({ type: 'error', text1: 'Elaboración futura', text2: `${nombre}: no puede ser posterior a hoy.` });
        return null;
      }
      if (d.fecha_vencimiento < hoy) {
        showToast({ type: 'error', text1: 'Vencimiento anterior a hoy', text2: `${nombre}: revisa la fecha.` });
        return null;
      }
    }
    return detalles;
  }, [lineas]);

  const continuarDetalles = useCallback(() => {
    if (lineas.length === 0) {
      showToast({ type: 'error', text1: 'Agrega al menos un producto' });
      return;
    }
    const detalles = construirDetalles();
    if (!detalles) return;
    setPaso(3);
  }, [lineas.length, construirDetalles]);

  const registrar = useCallback(async () => {
    if (guardando) return;
    const detalles = construirDetalles();
    if (!detalles || detalles.length === 0) return;
    setGuardando(true);
    try {
      const res = await comprasService.create({
        detalles,
        proveedor: proveedor.trim() || null,
        telefono: telefono.trim() || null,
        observaciones: observaciones.trim() || null,
        metodo_pago: metodoPago,
      });
      if (!res.success) {
        showToast({ type: 'error', text1: 'No se pudo registrar la compra', text2: res.message });
        return;
      }
      showToast({
        type: 'success',
        text1: 'Compra registrada',
        text2: res.data?.folio ? `Folio ${res.data.folio}` : undefined,
      });
      router.back();
    } catch (err) {
      showToast({
        type: 'error',
        text1: 'Error de red al registrar',
        text2: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setGuardando(false);
    }
  }, [guardando, construirDetalles, proveedor, telefono, observaciones, metodoPago, router]);

  const descartar = useCallback(() => {
    setDescartarVisible(false);
    router.back();
  }, [router]);

  return {

    catalog,
    categorias,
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
    categoriaSel,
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
  };
}
