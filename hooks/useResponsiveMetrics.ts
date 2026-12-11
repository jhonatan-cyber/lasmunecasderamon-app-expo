import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { computeResponsiveMetrics, type ResponsiveMetrics } from '@/utils/responsive';

export function useResponsiveMetrics(): ResponsiveMetrics {
    const { width, height } = useWindowDimensions();
    return useMemo(() => computeResponsiveMetrics(width, height), [width, height]);
}
