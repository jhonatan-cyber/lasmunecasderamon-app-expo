import { Platform } from 'react-native';

export const LIST_PERF_PROPS = {
    initialNumToRender: 8,
    windowSize: 7,
    maxToRenderPerBatch: 8,
    removeClippedSubviews: Platform.OS !== 'web',
} as const;
