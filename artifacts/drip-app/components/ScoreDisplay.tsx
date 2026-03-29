import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, getTierColor, getTierLabel } from '@/constants/colors';

interface ScoreDisplayProps {
  score: number;
  size?: 'large' | 'small';
  animated?: boolean;
}

export function ScoreDisplay({ score, size = 'large', animated = true }: ScoreDisplayProps) {
  const [displayScore, setDisplayScore] = useState(animated ? 0 : score);
  const tierColor = getTierColor(score);
  const tierLabel = getTierLabel(score);
  const isLarge = size === 'large';

  useEffect(() => {
    if (!animated) {
      setDisplayScore(score);
      return;
    }

    let frame: ReturnType<typeof requestAnimationFrame>;
    const startTime = Date.now();
    const duration = 1500;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Number((eased * score).toFixed(1)));

      if (progress < 1) {
        frame = requestAnimationFrame(animate);
      }
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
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
