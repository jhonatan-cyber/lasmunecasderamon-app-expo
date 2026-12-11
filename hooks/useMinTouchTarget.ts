import { useMemo } from 'react';
import { MIN_TOUCH_TARGET } from '@/constants/spacing';

export function useMinTouchTarget(width?: number, height?: number) {
    const hitSlop = useMemo(() => {
        if (width === undefined || height === undefined) {

            return { top: 12, right: 12, bottom: 12, left: 12 };
        }

        const hDiff = Math.max(0, MIN_TOUCH_TARGET - height);
        const wDiff = Math.max(0, MIN_TOUCH_TARGET - width);

if (hDiff === 0 && wDiff === 0) {
            return undefined;
        }

        return {
            top: hDiff / 2,
            right: wDiff / 2,
            bottom: hDiff / 2,
            left: wDiff / 2,
        };
    }, [width, height]);

    return hitSlop;
}
