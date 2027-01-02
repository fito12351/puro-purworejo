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

/**
 * SoftyMotion — Native-driver 60fps tactile animation primitives for Puro Mobile Apps.
 * Zero native C++ dependencies -> fast, reliable Expo SDK 53 & Android Gradle builds.
 */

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
            Animated.spring(scale, {
              toValue: scaleTo,
              tension: 260,
              friction: 14,
              useNativeDriver: true,
            }),
            Animated.spring(translateY, {
              toValue: pressOffsetY,
              tension: 260,
              friction: 14,
              useNativeDriver: true,
            }),
          ]).start();
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          Animated.parallel([
            Animated.spring(scale, {
              toValue: 1,
              tension: 220,
              friction: 11,
              useNativeDriver: true,
            }),
            Animated.spring(translateY, {
              toValue: 0,
              tension: 220,
              friction: 11,
              useNativeDriver: true,
            }),
          ]).start();
          onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function SoftyPopBadge({
  triggerKey,
  children,
  style,
}: {
  triggerKey: string | number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    scale.setValue(0.84);
    Animated.spring(scale, {
      toValue: 1,
      tension: 220,
      friction: 8,
      useNativeDriver: true,
    }).start();
  }, [triggerKey, scale]);

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      {children}
    </Animated.View>
  );
}

export function SoftyPulseDot({
  color = '#249F5D',
  size = 10,
}: {
  color?: string;
  size?: number;
}) {
  const ringScale = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(ringScale, {
          toValue: 2.3,
          duration: 1400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 1400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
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
  size = 120,
  active = true,
}: {
  color?: string;
  size?: number;
  active?: boolean;
}) {
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      wave1.setValue(0);
      wave2.setValue(0);
      return;
    }
    const loop1 = Animated.loop(
      Animated.timing(wave1, {
        toValue: 1,
        duration: 2100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );
    const loop2 = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        Animated.timing(wave2, {
          toValue: 1,
          duration: 2100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );
    loop1.start();
    loop2.start();
    return () => {
      loop1.stop();
      loop2.stop();
    };
  }, [active, wave1, wave2]);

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
        opacity: val.interpolate({ inputRange: [0, 1], outputRange: [0.65, 0] }),
        transform: [{ scale: val.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1.55] }) }],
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
          backgroundColor: '#E3EEE8',
          borderWidth: 1.5,
          borderColor: '#C9DFD4',
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}
