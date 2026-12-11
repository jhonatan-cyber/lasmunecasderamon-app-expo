import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotion(): boolean {
    const [reducedMotion, setReducedMotion] = useState(false);

    useEffect(() => {
        let active = true;

        if (typeof AccessibilityInfo?.isReduceMotionEnabled !== 'function') {
            return;
        }

        AccessibilityInfo.isReduceMotionEnabled()
            .then((enabled) => {
                if (active) setReducedMotion(enabled);
            })
            .catch(() => {

            });

        const subscription = AccessibilityInfo.addEventListener?.(
            'reduceMotionChanged',
            (enabled) => setReducedMotion(enabled),
        );

        return () => {
            active = false;
            subscription?.remove();
        };
    }, []);

    return reducedMotion;
}
