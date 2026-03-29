import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Colors, getTierColor, getTierLabel } from '@/constants/colors';
import { Fonts } from '@/constants/typography';

interface ScoreDisplayProps {
  score: number;
  size?: 'large' | 'small';
}

const AnimatedText = Animated.createAnimatedComponent(Text);

export function ScoreDisplay({ score, size = 'large' }: ScoreDisplayProps) {
  const animatedScore = useSharedValue(0);
  const tierColor = getTierColor(score);
  const tierLabel = getTierLabel(score);
  const isLarge = size === 'large';

  useEffect(() => {
    animatedScore.value = withTiming(score, {
      duration: 1500,
      easing: Easing.out(Easing.cubic),
    });
  }, [score]);

  return (
    <View style={styles.container}>
      <Text
        style={[
          isLarge ? styles.scoreLarge : styles.scoreSmall,
          { color: tierColor },
        ]}
      >
        {score.toFixed(1)}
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
