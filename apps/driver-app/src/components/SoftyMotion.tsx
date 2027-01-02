import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';

export function SoftyScreenTransition({
  routeKey,
  children,
  style,
}: {
  routeKey: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(14);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        tension: 120,
        friction: 14,
        useNativeDriver: true,
      }),
    ]).start();
  }, [routeKey, opacity, translateY]);

  return (
    <Animated.View style={[{ flex: 1, opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

export function SoftyFadeIn({
  children,
  delay = 0,
  slideY = 16,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  slideY?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(slideY)).current;

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 110,
          friction: 13,
          useNativeDriver: true,
        }),
      ]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, opacity, translateY]);

  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

export function SoftyPressable({
  children,
  style,
  containerStyle,
  scaleTo = 0.96,
  pressOffsetY = 2,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  pressOffsetY?: number;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const flat: ViewStyle = StyleSheet.flatten(style) ?? {};
  const outerLayout: ViewStyle = {};
  if (flat.flex !== undefined) outerLayout.flex = flat.flex;
  if (flat.flexGrow !== undefined) outerLayout.flexGrow = flat.flexGrow;
  if (flat.flexShrink !== undefined) outerLayout.flexShrink = flat.flexShrink;
  if (flat.alignSelf !== undefined) outerLayout.alignSelf = flat.alignSelf;

  return (
    <Animated.View style={[outerLayout, containerStyle, { transform: [{ scale }, { translateY }] }]}>
      <Pressable
        {...rest}
        style={style}
        onPressIn={(e) => {
          Animated.parallel([
            Animated.spring(scale, { toValue: scaleTo, tension: 260, friction: 14, useNativeDriver: true }),
            Animated.spring(translateY, { toValue: pressOffsetY, tension: 260, friction: 14, useNativeDriver: true }),
          ]).start();
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          Animated.parallel([
            Animated.spring(scale, { toValue: 1, tension: 220, friction: 11, useNativeDriver: true }),
            Animated.spring(translateY, { toValue: 0, tension: 220, friction: 11, useNativeDriver: true }),
          ]).start();
          onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function SoftyPulseDot({ color = '#F6C945', size = 10 }: { color?: string; size?: number }) {
  const ringScale = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(ringScale, { toValue: 2.4, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(ringOpacity, { toValue: 0, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [ringScale, ringOpacity]);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: ringOpacity,
          transform: [{ scale: ringScale }],
        }}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          borderWidth: 1.5,
          borderColor: '#172620',
        }}
      />
    </View>
  );
}

export function SoftyRadarRings({
  color = '#F6C945',
  size = 140,
  active = true,
}: {
  color?: string;
  size?: number;
  active?: boolean;
}) {
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      wave1.setValue(0);
      wave2.setValue(0);
      wave3.setValue(0);
      return;
    }
    const makeLoop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 2400,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      );
    const l1 = makeLoop(wave1, 0);
    const l2 = makeLoop(wave2, 800);
    const l3 = makeLoop(wave3, 1600);
    l1.start();
    l2.start();
    l3.start();
    return () => {
      l1.stop();
      l2.stop();
      l3.stop();
    };
  }, [active, wave1, wave2, wave3]);

  if (!active) return null;

  const renderRing = (val: Animated.Value) => (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: color,
        opacity: val.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
        transform: [{ scale: val.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.7] }) }],
      }}
    />
  );

  return (
    <View
      pointerEvents="none"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      {renderRing(wave1)}
      {renderRing(wave2)}
      {renderRing(wave3)}
    </View>
  );
}

export function SoftyShimmerCard({
  height = 84,
  borderRadius = 18,
  style,
}: {
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.92, duration: 750, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        {
          height,
          borderRadius,
          backgroundColor: '#FEF6D8',
          borderWidth: 1.5,
          borderColor: '#EBD68B',
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}
