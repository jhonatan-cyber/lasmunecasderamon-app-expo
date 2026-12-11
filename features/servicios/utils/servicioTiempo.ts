import { calculateRemainingTime, parseDateSafe } from "@/utils/timeUtils";

export interface TiempoServicio {

  restante: number;

  transcurrido: number;
  totalSegundos: number;

  progreso: number;

  excedidoSegundos: number;
  estaExcedido: boolean;
  estaCritico: boolean;
  estaPausado: boolean;
}

export function tiempoServicio(
  timer: { startTime: Date | string; duration: number; isPaused: boolean; remainingTime: number },
  serverOffset = 0,
  now = Date.now(),
): TiempoServicio {
  const totalSegundos = Math.max(0, Math.round(Number(timer.duration) || 0) * 60);
  const restante = calculateRemainingTime(timer, serverOffset, now);
  const estaPausado = Boolean(timer.isPaused);

  let transcurrido = Math.max(0, totalSegundos - restante);
  let excedidoSegundos = 0;

  if (!estaPausado) {
    const start = typeof timer.startTime === "string" ? parseDateSafe(timer.startTime) : timer.startTime;
    const transcurridoReal = Math.floor((now + serverOffset - start.getTime()) / 1000);
    transcurrido = Math.min(totalSegundos, Math.max(0, transcurridoReal));
    excedidoSegundos = Math.max(0, transcurridoReal - totalSegundos);
  }

  return {
    restante,
    transcurrido,
    totalSegundos,
    progreso: totalSegundos > 0 ? transcurrido / totalSegundos : 0,
    excedidoSegundos,
    estaExcedido: excedidoSegundos > 0,
    estaCritico: restante > 0 && restante < 60,
    estaPausado,
  };
}
