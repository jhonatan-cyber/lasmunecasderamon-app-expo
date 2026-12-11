import { TABLET_MIN_WIDTH } from '@/utils/responsive';

export const BREAKPOINTS = {
  sm: 375,
  md: 414,
  lg: TABLET_MIN_WIDTH,
  xl: 1024,
  xxl: 1280,
} as const;

export type BreakpointKey = keyof typeof BREAKPOINTS;
