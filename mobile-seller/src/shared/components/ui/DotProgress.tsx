'use client';

import React from 'react';
import { View, Animated, StyleSheet } from 'react-native';

interface DotProgressProps {
  size?: number;
  color?: string;
  style?: any;
}

export function DotProgress({ size = 8, color = '#1976d2', style }: DotProgressProps) {
  const animatedValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(animatedValue, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]),
    ).start();
  }, [animatedValue]);

  const interpolate = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.3],
  });

  return (
    <View style={[styles.container, style]}>
      {[0, 1, 2].map((i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
            { opacity: interpolate, transform: [{ scale: interpolate }] },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center' },
  dot: { margin: 4 },
});
