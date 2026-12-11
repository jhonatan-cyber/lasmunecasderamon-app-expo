import {
  preciosCortoAnfitriona,
  esCortoAnfitriona,
} from "./hostessShortPrices";

import type { SaleOption, SaleType } from "@/types/sale-options";
export type { SaleOption } from "@/types/sale-options";
export function parseOpcionesVenta(raw: unknown): SaleOption[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export type SaleChoice =
  SaleType | "botella_sin_anfitriona" | "shot_anfitriona" | `shot_anfitriona:${number}`;

export const esBotella = (value: string) =>
  value === "botella" || value === "botella_sin_anfitriona";

function nombreBotella(
  acompanamiento?: SaleOption["acompanamiento"],
): string {
  const unidades = Number(acompanamiento?.unidades ?? 0);
  if (unidades <= 0) return "Botella";
  const tipo = acompanamiento?.tipo
    ? acompanamiento.tipo === "gaseosa"
      ? "gaseosas"
      : "sodas"
    : "acompañamientos";
  return `Botella · ${unidades} ${tipo}`;
}

export interface OpcionVentaProducto {
  value: SaleChoice;

  nombre: string;
  precio: number;
  comision: number;
  esShot: boolean;
}

export interface VentaProductoResuelta {
  opciones: OpcionVentaProducto[];

  tieneShot: boolean;

  tieneShotAnfitriona: boolean;

  tipoVenta: SaleChoice;
  esShot: boolean;
  precio: number;
  comision: number;

  precioBotella: number;
  comisionBotella: number;

  maxCantidad: number;
}

export function resolverVentaProducto(
  producto: any,
  eleccion?: SaleChoice,
): VentaProductoResuelta {

const opcionesVenta: SaleOption[] =
    parseOpcionesVenta(producto?.opciones_venta) ?? [];
  const opcionShot = opcionesVenta.find((opcion) => opcion.tipo === "shot");
  const opcionBotella = opcionesVenta.find(
    (opcion) => opcion.tipo === "botella",
  );

  const precioBotella = Number(
    opcionBotella?.precio ?? producto?.precio ?? producto?.price ?? 0,
  );
  const comisionBotella = Number(
    opcionBotella?.comision ?? producto?.comision ?? producto?.commission ?? 0,
  );
  const precioShotCliente = Number(opcionShot?.precio ?? 0);
  const preciosAnfitriona = preciosCortoAnfitriona(opcionShot);
  const tieneShotCliente = Boolean(opcionShot && precioShotCliente > 0);
  const tieneShotAnfitriona = preciosAnfitriona.length > 0;
  const tieneShot = tieneShotCliente || tieneShotAnfitriona;
  const botellaHabilitada =
    opcionBotella?.en_venta !== false &&
    (opcionBotella?.en_venta === true || opcionBotella?.vender_con_anfitriona !== false) &&
    precioBotella > 0;

  const opciones: OpcionVentaProducto[] = [
    ...(botellaHabilitada && (opcionBotella || !tieneShot)
      ? [{
          value: "botella" as SaleChoice,
          nombre: nombreBotella(opcionBotella?.acompanamiento),
          precio: precioBotella,
          comision: comisionBotella,
          esShot: false,
        }]
      : []),
    ...(opcionBotella?.en_venta !== false && Number(opcionBotella?.precio_sin_anfitriona) > 0
      ? [{
          value: "botella_sin_anfitriona" as SaleChoice,
          nombre: "Botella sin anfitriona",
          precio: Number(opcionBotella!.precio_sin_anfitriona),
          comision: 0,
          esShot: false,
        }]
      : []),
    ...(tieneShotCliente
      ? [
          {
            value: "shot" as SaleChoice,
            nombre: tieneShotAnfitriona ? "Corto cliente" : "Corto",
            precio: precioShotCliente,
            comision: 0,
            esShot: true,
          },
        ]
      : []),
    ...(tieneShotAnfitriona
      ? [
          ...preciosAnfitriona.map((row, index) => ({
            value: (index === 0
              ? "shot_anfitriona"
              : `shot_anfitriona:${index}`) as SaleChoice,
            nombre:
              preciosAnfitriona.length > 1
                ? `Corto anfitriona · $${row.precio.toLocaleString("es-CL")}`
                : "Corto anfitriona",
            precio: row.precio,
            comision: row.comision,
            esShot: true,
          })),
        ]
      : []),
  ];

  const tipoVenta: SaleChoice =
    eleccion &&
    (esCortoAnfitriona(eleccion) || eleccion === "botella_sin_anfitriona") &&
    opciones.some((option) => option.value === eleccion)
      ? eleccion
      : (eleccion === "shot" || (eleccion && esCortoAnfitriona(eleccion))) &&
          tieneShotCliente
        ? "shot"
        : (opciones[0]?.value ?? "botella");

  const elegida =
    opciones.find((opcion) => opcion.value === tipoVenta) ?? opciones[0] ?? null;
  const maxCantidad = elegida?.esShot ? 99 : Number(producto?.stock_bar ?? 0);

  return {
    opciones,
    tieneShot,
    tieneShotAnfitriona,
    tipoVenta,
    esShot: Boolean(elegida?.esShot),
    precio: elegida?.precio ?? 0,
    comision: elegida?.comision ?? 0,
    precioBotella,
    comisionBotella,
    maxCantidad,
  };
}

export function etiquetaTipoVenta(item: {
  tipo_venta?: string;
  shot_anfitriona?: boolean;
}): string | null {
  if (item?.tipo_venta !== "shot") return null;
  return item?.shot_anfitriona ? "Corto anfitriona" : "Corto cliente";
}

export function etiquetaOpcionVenta(
  opcion: OpcionVentaProducto,
  opciones: OpcionVentaProducto[],
): string {
  if (opcion.value !== "botella") return opcion.nombre;
  return opciones.some((otra) => otra.value === "botella_sin_anfitriona")
    ? opcion.nombre.replace(/^Botella/, "Botella con anfitriona")
    : opcion.nombre;
}

export interface PrecioOpcionVenta {
  label: string;
  precio: number;
  comision: number;
}

export function preciosOpcionesVenta(raw: unknown): PrecioOpcionVenta[] {
  const filas: PrecioOpcionVenta[] = [];
  for (const option of parseOpcionesVenta(raw)) {
    if (option.en_venta === false) continue;
    if (option.tipo === "botella") {
      const sinAnfitriona = Number(option.precio_sin_anfitriona ?? 0);
      const precio =
        option.vender_con_anfitriona === false ? 0 : Number(option.precio ?? 0);
      if (precio > 0) {
        filas.push({
          label: sinAnfitriona > 0 ? "Con anfitriona" : "Botella",
          precio,
          comision: Number(option.comision ?? 0),
        });
      }
      if (sinAnfitriona > 0) {
        filas.push({
          label: "Botella sin anfitriona",
          precio: sinAnfitriona,
          comision: 0,
        });
      }
      continue;
    }
    const anfitrionas = preciosCortoAnfitriona(option);
    const precioCliente = Number(option.precio ?? 0);
    if (precioCliente > 0) {
      filas.push({
        label: anfitrionas.length > 0 ? "Corto cliente" : "Corto",
        precio: precioCliente,
        comision: 0,
      });
    }
    anfitrionas.forEach((row, index) => {
      filas.push({
        label:
          anfitrionas.length > 1
            ? `Corto anfitriona ${index + 1}`
            : "Corto anfitriona",
        precio: Number(row.precio ?? 0),
        comision: Number(row.comision ?? 0),
      });
    });
  }
  return filas;
}
