import { useCallback, useRef, useLayoutEffect } from 'react';

export function useStableCallback<T extends (...args: any[]) => any>(
  callback: T,
): T {
  const ref = useRef(callback);

useLayoutEffect(() => { ref.current = callback; }, [callback]);

return useCallback((...args: any[]) => ref.current(...args), []) as T;
}
