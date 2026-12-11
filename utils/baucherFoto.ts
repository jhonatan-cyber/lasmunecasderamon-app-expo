import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { BAUCHER_FOTO_MAX_CHARS } from "@lasmunecasderamon/validations";

const ANCHO_OBJETIVO = 1600;

const CALIDADES = [0.6, 0.4, 0.25] as const;

export type ResultadoAjusteBaucher =
  | { ok: true; dataUrl: string }
  | { ok: false; motivo: "no-cabe" | "no-se-pudo" };

export async function ajustarFotoBaucher(
  dataUrl: string,
  uri?: string | null,
): Promise<ResultadoAjusteBaucher> {
  if (dataUrl.length <= BAUCHER_FOTO_MAX_CHARS) return { ok: true, dataUrl };

  const fuente = uri || dataUrl;
  let falloDeManipulacion = false;

  for (const compress of CALIDADES) {
    try {
      const referencia = await ImageManipulator.manipulate(fuente)
        .resize({ width: ANCHO_OBJETIVO })
        .renderAsync();
      const guardada = await referencia.saveAsync({
        compress,
        base64: true,
        format: SaveFormat.JPEG,
      });
      if (!guardada.base64) {
        falloDeManipulacion = true;
        continue;
      }
      const ajustada = `data:image/jpeg;base64,${guardada.base64}`;
      if (ajustada.length <= BAUCHER_FOTO_MAX_CHARS) return { ok: true, dataUrl: ajustada };
    } catch {

      falloDeManipulacion = true;
    }
  }

  return { ok: false, motivo: falloDeManipulacion ? "no-se-pudo" : "no-cabe" };
}
