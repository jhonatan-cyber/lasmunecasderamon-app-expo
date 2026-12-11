

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const aISO = (anio: number, mes: number, dia: number) =>
  `${String(anio).padStart(4, '0')}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

export const hoyISO = (): string => {
  const hoy = new Date();
  return aISO(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
};

export const esFechaISO = (valor?: string | null): boolean => {
  if (!valor || !ISO_DATE.test(valor)) return false;

  const [anio, mes, dia] = valor.split('-').map(Number);
  const esBisiesto = anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0);
  const diasPorMes = [31, esBisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasPorMes[mes - 1];
};

export const sumarMeses = (fecha: string, meses: number): string | null => {
  if (!esFechaISO(fecha) || !Number.isInteger(meses) || meses <= 0) return null;
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const objetivo = new Date(0);
  objetivo.setUTCFullYear(anio, mes - 1 + meses, 1);
  const ultimoDia = new Date(0);
  ultimoDia.setUTCFullYear(objetivo.getUTCFullYear(), objetivo.getUTCMonth() + 1, 0);
  const ultimoDiaDelMes = ultimoDia.getUTCDate();
  const diaFinal = Math.min(dia, ultimoDiaDelMes);
  return aISO(objetivo.getUTCFullYear(), objetivo.getUTCMonth(), diaFinal);
};

export const vencimientoCalculado = (
  elaboracion: string,
  duracion: string,
): string | null => {
  const base = esFechaISO(elaboracion) ? elaboracion : hoyISO();
  return sumarMeses(base, Number(duracion));
};
