import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import logger from '@/utils/logger';

export const RUTA_PANTALLA_ASISTENCIA = '/(app)/cajero/pantalla-asistencia';

export function esRutaPantallaAsistencia(segmentos: readonly string[]): boolean {
  return segmentos[segmentos.length - 1] === 'pantalla-asistencia';
}

const STORAGE_KEY = 'modoPantallaAsistencia';

interface ModoPantallaPersistido {
  nombre: string;
}

interface ModoPantallaState {

  activo: boolean;

  nombre: string | null;

  cargado: boolean;
  activar: (nombre: string) => Promise<void>;
  desactivar: () => Promise<void>;
  cargar: () => Promise<void>;
}

function parsePersistido(raw: string | null): ModoPantallaPersistido | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ModoPantallaPersistido>;
    if (typeof parsed?.nombre !== 'string' || parsed.nombre.trim().length === 0) return null;
    return { nombre: parsed.nombre };
  } catch {
    return null;
  }
}

export const useModoPantallaStore = create<ModoPantallaState>((set) => ({
  activo: false,
  nombre: null,
  cargado: false,

  activar: async (nombre) => {
    set({ activo: true, nombre });
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ nombre }));
    } catch (error) {
      logger.captureException(error, { context: 'modoPantallaStore:activar' });
    }
  },

  desactivar: async () => {
    set({ activo: false, nombre: null });
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      logger.captureException(error, { context: 'modoPantallaStore:desactivar' });
    }
  },

  cargar: async () => {
    try {
      const persistido = parsePersistido(await AsyncStorage.getItem(STORAGE_KEY));
      set({ activo: persistido !== null, nombre: persistido?.nombre ?? null, cargado: true });
    } catch (error) {
      logger.captureException(error, { context: 'modoPantallaStore:cargar' });
      set({ activo: false, nombre: null, cargado: true });
    }
  },
}));
