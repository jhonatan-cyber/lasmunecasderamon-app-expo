import { describe, expect, it } from 'vitest';
import { NetworkError } from '@/api/errors';

describe('NetworkError', () => {
  it('no atribuye el fallo a un servidor local', () => {
    expect(new NetworkError().message).toBe(
      'Error de conexión con la API. Verifica tu conexión e inténtalo de nuevo.',
    );
  });
});