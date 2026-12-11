import { useEffect, useState } from 'react';
import { obtenerConfiguracionesRaw } from '@/services';

const configCache: Record<string, string | number | boolean> = {};
let cacheLoaded = false;

async function ensureConfigs() {
  if (cacheLoaded) return;
  try {
    const res = await obtenerConfiguracionesRaw<
      Record<string, Record<string, string | number | boolean>>
    >();
    if (res && res.success && res.data) {
      for (const category of Object.keys(res.data)) {
        for (const key of Object.keys(res.data[category])) {
          configCache[`${category}.${key}`] = res.data[category][key];
        }
      }
      cacheLoaded = true;
    }
  } catch {

  }
}

export function useConfigValue<T = string>(category: string, key: string, defaultValue: T): T {
  const [value, setValue] = useState<T>(defaultValue);

  useEffect(() => {
    const cacheKey = `${category}.${key}`;
    ensureConfigs().then(() => {
      if (configCache[cacheKey] !== undefined) {
        setValue(configCache[cacheKey] as T);
      }
    });
  }, [category, key, defaultValue]);

  return (configCache[`${category}.${key}`] as T | undefined) ?? value;
}
