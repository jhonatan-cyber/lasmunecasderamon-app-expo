import { describe, expect, it } from "vitest";
import { configurationsSchema } from "@lasmunecasderamon/validations";
import {
  actualizarMostrarServicios,
  configuracionesQueryOptions,
  mostrarServiciosEnMenu,
} from "@/services/configuraciones";

describe("visibilidad de Servicios en el menú móvil", () => {
  it("oculta la pestaña cuando la configuración del servidor es false", () => {
    const configuraciones = configurationsSchema.parse({
      sistema: { mostrar_menu_servicios: false },
    });

    expect(mostrarServiciosEnMenu(configuraciones, false)).toBe(false);
  });

  it("mantiene la pestaña visible por defecto mientras carga o si falta la clave", () => {
    const configuraciones = configurationsSchema.parse({ sistema: {} });

    expect(mostrarServiciosEnMenu(undefined, true)).toBe(false);
    expect(mostrarServiciosEnMenu(undefined, false)).toBe(true);
    expect(mostrarServiciosEnMenu(configuraciones, false)).toBe(true);
  });

  it("actualiza la configuración al volver a primer plano", () => {
    expect(configuracionesQueryOptions.refetchOnWindowFocus).toBe("always");
  });

  it("aplica el valor recibido en tiempo real sin reemplazar otras configuraciones", () => {
    const configuraciones = configurationsSchema.parse({
      facturacion: { impuesto_iva: 19 },
      sistema: { mostrar_menu_servicios: true },
    });

    expect(actualizarMostrarServicios(configuraciones, false)).toEqual({
      facturacion: { impuesto_iva: 19 },
      sistema: { mostrar_menu_servicios: false },
    });
    expect(actualizarMostrarServicios(undefined, false)).toBeUndefined();
  });
});