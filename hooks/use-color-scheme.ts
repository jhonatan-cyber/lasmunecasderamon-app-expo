import { useEffect, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import { useAppearanceStore } from '@/store/appearanceStore';

export function useColorScheme(): 'light' | 'dark' {
  const storedScheme = useAppearanceStore((state) => state.scheme);

const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(() => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.matchMedia) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
      }
      return 'light';
    }
    return Appearance?.getColorScheme?.() === 'dark' ? 'dark' : 'light';
  });

useEffect(() => {
    if (Platform.OS === 'web') {

      if (typeof window !== 'undefined' && window.matchMedia) {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const handler = (e: MediaQueryListEvent) => {
          setSystemScheme(e.matches ? 'dark' : 'light');
        };
        mediaQuery.addEventListener('change', handler);
        return () => mediaQuery.removeEventListener('change', handler);
      }
    } else {

const subscription = Appearance?.addChangeListener?.(
        ({ colorScheme }) => {
          setSystemScheme(colorScheme === 'dark' ? 'dark' : 'light');
        },
      );

      return () => subscription?.remove();
    }
    return () => {};
  }, []);

return storedScheme ?? systemScheme;
}
