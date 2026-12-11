import { API_URL } from '@/api/base-url';
import { ensureTokenInMemory, refreshAccessToken } from '@/api/token';

export class BaucherNoDisponibleError extends Error {
  constructor() {
    super('El baucher ya no está disponible');
    this.name = 'BaucherNoDisponibleError';
  }
}

export class BaucherNoCargableError extends Error {
  constructor(message = 'No se pudo cargar el baucher') {
    super(message);
    this.name = 'BaucherNoCargableError';
  }
}

async function pedirFoto(endpoint: string): Promise<Response> {
  const token = await ensureTokenInMemory();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    return await fetch(`${API_URL}${endpoint}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function leerComoDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new BaucherNoCargableError());
    reader.readAsDataURL(blob);
  });
}

export async function cargarImagenBaucher(endpoint: string): Promise<string> {
  let res = await pedirFoto(endpoint);

if (res.status === 401) {
    const renovado = await refreshAccessToken().catch(() => false);
    if (renovado) res = await pedirFoto(endpoint);
  }

  if (res.status === 404) throw new BaucherNoDisponibleError();
  if (!res.ok) throw new BaucherNoCargableError(`HTTP ${res.status}`);

  return leerComoDataUrl(await res.blob());
}
