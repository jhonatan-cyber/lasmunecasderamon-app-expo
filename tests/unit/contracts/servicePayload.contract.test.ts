import { describe, expect, it } from "vitest";
import { ServiceCreateSchema } from "@lasmunecasderamon/validations";

const METODOS_DE_PAGO_DEL_SERVICIO = [
  "efectivo",
  "tarjeta",
  "transferencia",
  "prepago",
  "mixto",
] as const;

function construirServicio(metodo_pago: (typeof METODOS_DE_PAGO_DEL_SERVICIO)[number]) {
  return {
    codigo: "SERVICIO01",
    fecha_crea: "2026-11-28T12:00:00.000Z",
    cliente_id: null,
    clientes: [],
    habitacion_id: "hab-1",
    producto_incluido_presentacion_id: null,
    precio_habitacion: 0,
    precio_servicio: 10000,
    iva: 1900,
    sub_total: 10000,
    total: 11900,
    tiempo: 30,
    metodo_pago,
    usuarios: ["host-1"],
    ...(metodo_pago === "transferencia"
      ? { baucher_foto: "data:image/jpeg;base64,SG9sYQ==" }
      : {}),
  };
}

describe("contrato del payload de servicio con el dashboard", () => {
  it.each(METODOS_DE_PAGO_DEL_SERVICIO)(
    "valida el alta de servicio con método %s",
    (metodo_pago) => {
      const payload = construirServicio(metodo_pago);
      const parsed = ServiceCreateSchema.safeParse(payload);

      expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
      expect(payload).toHaveProperty("codigo");
      expect(payload).toHaveProperty("fecha_crea");
    },
  );

  it("conserva el baucher para el servicio pagado por transferencia", () => {
    const parsed = ServiceCreateSchema.safeParse(construirServicio("transferencia"));

    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    if (parsed.success) {
      expect(parsed.data.baucher_foto).toBe("data:image/jpeg;base64,SG9sYQ==");
    }
  });

  it("exige el baucher para un servicio pagado por transferencia", () => {
    const { baucher_foto: _omitido, ...payload } = construirServicio("transferencia");

    expect(ServiceCreateSchema.safeParse(payload).success).toBe(false);
  });
});