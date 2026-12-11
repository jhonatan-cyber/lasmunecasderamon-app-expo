import { describe, expect, it } from "vitest";
import { formatServiceDetail } from "@/features/servicios/utils/servicioDetalle";

describe("formatServiceDetail", () => {
  it("calcula totales y normaliza los datos del detalle", () => {
    const detail = formatServiceDetail(
      {
        precio_servicio: 100,
        precio_habitacion: 50,
        iva: 10,
        anfitrionas_ids: ["1", "2"],
        anfitrionas: "Ana, Bea",
        habitacion_comision: 30,
        fecha_crea: "2024-01-02T03:04:05.000Z",
        creator_nombre: "Ada",
        creator_apellido: "Lovelace",
        solicitante: "Caja",
      },
      false,
    );

    expect(detail).toMatchObject({
      roomName: "Servicio de barra",
      precio_servicio: 100,
      precio_habitacion: 50,
      iva: 10,
      total: 160,
      total_usuarios: 2,
      habitacion_comision: 30,
      comision_individual: 15,
      total_comision: 30,
      created_at: "2024-01-02T03:04:05.000Z",
      fecha_crea: "2024-01-02T03:04:05.000Z",
      waiter_name: "Ada Lovelace",
      solicitante_name: "Caja",
      solicitante_foto: null,
    });
  });

  it("prioriza los totales del servidor cuando están disponibles", () => {
    const detail = formatServiceDetail(
      {
        precio_servicio: 100,
        precio_habitacion: 50,
        iva: 10,
        total: 999,
        total_usuarios: 5,
        habitacion_comision: 0,
        comision_individual: 13,
        total_comision: 64,
        roomName: "Suite",
        created_at: "2024-01-02T03:04:05.000Z",
        waiter_name: "Ana",
        solicitante_name: "Cliente",
      },
      true,
    );

    expect(detail).toMatchObject({
      roomName: "Suite",
      total: 999,
      total_usuarios: 5,
      comision_individual: 13,
      total_comision: 64,
      waiter_name: "Ana",
      solicitante_name: "Cliente",
    });
  });
});