import { useCallback, useEffect, useRef, useState } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useThemeTransition() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [prevDark, setPrevDark] = useState(isDark);
    const [fading, setFading] = useState(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const startFade = useCallback(() => {
        setFading(true);
        timeoutRef.current = setTimeout(() => {
            setFading(false);
        }, 200);
    }, []);

    useEffect(() => {
        if (prevDark !== isDark) {
            startFade();
            setPrevDark(isDark);
        }
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [isDark, prevDark, startFade]);

const opacity = fading ? 0 : 1;

    return { isDark, opacity, fading };
}
