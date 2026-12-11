import React, { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

type AnimatedStyleProp = {
  opacity?: number;
  translateY?: number;
  translateX?: number;
  scale?: number;

  height?: number;
};

type SpringConfig = {
  type: 'spring';
  delay?: number;
  damping?: number;
  stiffness?: number;
  mass?: number;
};

type TimingConfig = {
  type?: 'timing';
  delay?: number;
  duration?: number;
  easing?: any;

  loop?: boolean;

  repeatReverse?: boolean;
};

type TransitionConfig = SpringConfig | TimingConfig;

interface AnimatedViewProps {
  children?: ReactNode;

  from?: AnimatedStyleProp;

  animate?: AnimatedStyleProp;

  transition?: TransitionConfig;

  style?: StyleProp<ViewStyle>;

  [key: string]: any;
}

function animateSharedValue(
  sv: SharedValue<number>,
  toVal: number,
  config: TransitionConfig,
  delay: number,
) {

  let animation: number;

  if (config.type === 'spring') {
    const s = config as SpringConfig;
    animation = withSpring(toVal, {
      damping: s.damping ?? 10,
      stiffness: s.stiffness ?? 100,
      mass: s.mass ?? 1,
    }) as unknown as number;
  } else {
    const t = config as TimingConfig;
    animation = withTiming(toVal, {
      duration: t.duration ?? 300,
      easing: t.easing ?? Easing.out(Easing.quad),
    }) as unknown as number;
  }

if ((config as TimingConfig).loop) {
    const repeatReverse = (config as TimingConfig).repeatReverse ?? true;
    animation = withRepeat(animation, -1, repeatReverse) as unknown as number;
  }

if (delay > 0) {
    animation = withDelay(delay, animation as any) as unknown as number;
  }

  sv.value = animation;
}

export function AnimatedView({
  children,
  from = {},
  animate = {},
  transition = { type: 'timing', duration: 300 },
  style,
  ...rest
}: AnimatedViewProps) {

  const opacity = useSharedValue(from.opacity ?? 1);
  const translateY = useSharedValue(from.translateY ?? 0);
  const translateX = useSharedValue(from.translateX ?? 0);
  const scale = useSharedValue(from.scale ?? 1);
  const heightVal = useSharedValue(
    typeof from.height === 'number' ? from.height : -1,
  );
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const delay = transition.delay ?? 0;

const apply = (value: SharedValue<number>, target: number) => {
      if (reducedMotion) {
        value.value = target;
      } else {
        animateSharedValue(value, target, transition, delay);
      }
    };

    if (animate.opacity !== undefined) apply(opacity, animate.opacity);
    if (animate.translateY !== undefined) apply(translateY, animate.translateY);
    if (animate.translateX !== undefined) apply(translateX, animate.translateX);
    if (animate.scale !== undefined) apply(scale, animate.scale);
    if (animate.height !== undefined && typeof animate.height === 'number')
      apply(heightVal, animate.height);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    const transforms: Record<string, number>[] = [];
    if (translateX.value !== 0) transforms.push({ translateX: translateX.value });
    if (translateY.value !== 0) transforms.push({ translateY: translateY.value });
    if (scale.value !== 1) transforms.push({ scale: scale.value });

    return {
      opacity: opacity.value,
      ...(transforms.length > 0 ? { transform: transforms } : {}),
    } as any;
  });

const staticHeight = heightVal.value >= 0 ? { height: heightVal.value } : {};

  return (
    <Animated.View style={[style as any, staticHeight, animatedStyle]} {...rest}>
      {children}
    </Animated.View>
  );
}
