import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Colors, getTierColor } from '@/constants/colors';
import { Fonts } from '@/constants/typography';

interface CategoryBarProps {
  label: string;
  score: number;
  detail?: string;
  delay?: number;
}

export function CategoryBar({ label, score, detail, delay = 0 }: CategoryBarProps) {
  const width = useSharedValue(0);
  const tierColor = getTierColor(score);

  useEffect(() => {
    width.value = withDelay(
      delay,
      withTiming(score * 10, {
        duration: 800,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [score, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
  }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label.toUpperCase()}</Text>
        <Text style={[styles.score, { color: tierColor }]}>{score}/10</Text>
      </View>
      <View style={styles.barBg}>
        <Animated.View style={[styles.barFill, { backgroundColor: tierColor }, animatedStyle]} />
      </View>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  score: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
  },
  barBg: {
    height: 3,
    backgroundColor: Colors.lightGray,
    borderRadius: 1,
  },
  barFill: {
    height: 3,
    borderRadius: 1,
  },
  detail: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
});
