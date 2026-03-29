import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  withTiming,
  Easing,
  runOnJS,
  useAnimatedReaction,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Colors, getTierColor, getTierLabel } from '@/constants/colors';

interface ScoreDisplayProps {
  score: number;
  size?: 'large' | 'small';
  animated?: boolean;
}

export function ScoreDisplay({ score, size = 'large', animated = true }: ScoreDisplayProps) {
  const tierColor = getTierColor(score);
  const tierLabel = getTierLabel(score);
  const isLarge = size === 'large';
  const [displayScore, setDisplayScore] = useState(animated ? 0 : score);
  const hapticFired = useRef(false);

  const animatedScore = useSharedValue(animated ? 0 : score);

  const updateDisplay = (val: number) => {
    setDisplayScore(Number(val.toFixed(1)));
  };

  const fireHaptic = () => {
    if (!hapticFired.current && Platform.OS !== 'web') {
      hapticFired.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  useAnimatedReaction(
    () => animatedScore.value,
    (current) => {
      runOnJS(updateDisplay)(current);
      if (current >= score * 0.95) {
        runOnJS(fireHaptic)();
      }
    }
  );

  useEffect(() => {
    hapticFired.current = false;
    if (animated) {
      animatedScore.value = withTiming(score, {
        duration: 1500,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      animatedScore.value = score;
    }
  }, [score, animated]);

  return (
    <View style={styles.container}>
      <Text
        style={[
          isLarge ? styles.scoreLarge : styles.scoreSmall,
          { color: tierColor },
        ]}
      >
        {displayScore.toFixed(1)}
      </Text>
      <Text
        style={[
          styles.tierLabel,
          { color: tierColor, fontSize: isLarge ? 14 : 10 },
        ]}
      >
        {tierLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  scoreLarge: {
    fontSize: 64,
    fontFamily: 'CormorantGaramond_700Bold',
    lineHeight: 72,
  },
  scoreSmall: {
    fontSize: 32,
    fontFamily: 'CormorantGaramond_700Bold',
    lineHeight: 38,
  },
  tierLabel: {
    fontFamily: 'Outfit_600SemiBold',
    letterSpacing: 4,
    marginTop: 4,
  },
});
