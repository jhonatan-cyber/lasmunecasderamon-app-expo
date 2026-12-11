import {
  apiListSchema,
  cajaStatusSchema,
  serviceSnapshotSchema,
} from '@lasmunecasderamon/validations';

export const apiList = (data: unknown): Record<string, unknown>[] => {
  const parsed = apiListSchema.safeParse(data);
  return parsed.success ? parsed.data : [];
};

export const hayCajaAbierta = (data: unknown): boolean => {
  const parsed = cajaStatusSchema.safeParse(data);
  return parsed.success ? Boolean(parsed.data.hasOpenCaja) : false;
};

export const cajaAbiertaSiInformada = (data: unknown): boolean | null => {
  const parsed = cajaStatusSchema.safeParse(data);
  if (!parsed.success || typeof parsed.data.hasOpenCaja !== 'boolean') return null;
  return parsed.data.hasOpenCaja;
};

export const parseServiceSnapshot = (data: unknown) =>
  serviceSnapshotSchema.safeParse(data);
