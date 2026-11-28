import { describe, expect, it } from "vitest";
import { SolicitudServicioCreateSchema } from "@lasmunecasderamon/validations";

const METODOS_DE_PAGO = [
  "efectivo",
  "tarjeta",
  "transferencia",
  "prepago",
  "mixto",
] as const;

function construirSolicitud(
  metodo_pago: (typeof METODOS_DE_PAGO)[number],
) {
  return {
    codigo: "SOLICITUD01",
    cliente_id: 123,
    clientes: [123],
    habitacion_id: 7,
    producto_incluido_presentacion_id: null,
    precio_servicio: 20000,
    precio_habitacion: 50000,
    comision_anfitriona: 0,
    usuarios: [7],
    anfitrionas_ids: [7],
    metodo_pago,
    ...(metodo_pago === "transferencia"
      ? { baucher_foto: "data:image/jpeg;base64,SG9sYQ==" }
      : {}),
    tiempo: 60,
    total: 70000,
    iva: 0,
    num_clientes: 1,
  };
}

describe("contrato del payload de solicitud de servicio móvil", () => {
  it.each(METODOS_DE_PAGO)(
    "valida solicitudes pagadas con %s",
    (metodo_pago) => {
      const parsed = SolicitudServicioCreateSchema.safeParse(
        construirSolicitud(metodo_pago),
      );

      expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    },
  );

  it("exige el baucher para una solicitud pagada por transferencia", () => {
    const { baucher_foto: _omitido, ...payload } = construirSolicitud(
      "transferencia",
    );

    expect(SolicitudServicioCreateSchema.safeParse(payload).success).toBe(false);
  });
});