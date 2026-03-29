import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { useDemo } from '@/context/DemoContext';

const STATUS_TEXTS = [
  'ANALYZING SILHOUETTE',
  'READING COLOR PALETTE',
  'EVALUATING PROPORTIONS',
  'CHECKING TREND ALIGNMENT',
  'CALCULATING DRIP SCORE',
];

const DEMO_RESULT = {
  id: 0,
  overallScore: 8.7,
  styleArchetype: 'Avant-Garde Minimalist',
  archetypeDescription: 'A bold fusion of clean lines and unexpected details.',
  vibeTags: ['minimal', 'editorial', 'structured', 'monochrome'],
  scores: {
    fit: { score: 9, detail: 'Tailored silhouette with perfect proportions.' },
    color: { score: 8, detail: 'Strong neutral palette with a deliberate accent.' },
    style_coherence: { score: 9, detail: 'Each piece supports the overall narrative.' },
    trend_alignment: { score: 8, detail: 'Ahead of the curve while remaining wearable.' },
    signature_factor: { score: 9, detail: 'Distinctly personal, unmistakably intentional.' },
  },
  bestElement: 'Impeccable tailoring on the outerwear creates a commanding silhouette.',
  weakestElement: 'Footwear could push the boundary further for maximum impact.',
  occasionMatch: { casual: 7, date: 9, work: 6, formal: 8, street: 9 },
  upgrades: [
    { swap: 'Standard sneakers', with: 'Chunky sole leather boots', score_increase: 0.5, search_query: 'designer chunky leather boots', price_range: '$200-400' },
    { swap: 'Plain belt', with: 'Statement hardware belt', score_increase: 0.3, search_query: 'designer statement belt', price_range: '$150-300' },
  ],
  celebrityMatch: { name: 'Timothée Chalamet', match_percent: 82, why: 'Shared affinity for understated drama and avant-garde tailoring.' },
};

export default function AnalyzingScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri: string }>();
  const router = useRouter();
  const { token } = useAuth();
  const { isDemo } = useDemo();
  const insets = useSafeAreaInsets();
  const [statusIndex, setStatusIndex] = useState(0);
  const [error, setError] = useState('');

  const scanLineY = useSharedValue(0);
  const photoScale = useSharedValue(1);
  const dotOpacity = useSharedValue(0.3);

  useEffect(() => {
    scanLineY.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
    photoScale.value = withRepeat(
      withSequence(
        withTiming(1.03, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) })
      ),
      -1
    );
    dotOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 600 }),
        withTiming(0.3, { duration: 600 })
      ),
      -1
    );
  }, []);

  const textOpacity = useSharedValue(1);

  useEffect(() => {
    const interval = setInterval(() => {
      textOpacity.value = withTiming(0, { duration: 300 }, () => {
        textOpacity.value = withTiming(1, { duration: 300 });
      });
      setTimeout(() => {
        setStatusIndex((i) => (i + 1) % STATUS_TEXTS.length);
      }, 300);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!imageUri) return;

    if (isDemo) {
      const timer = setTimeout(() => {
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        router.replace({
          pathname: '/result',
          params: { scanId: '0', demoResult: JSON.stringify(DEMO_RESULT) },
        });
      }, 3000);
      return () => clearTimeout(timer);
    }

    if (!token) return;

    const uploadAndAnalyze = async () => {
      try {
        const baseUrl = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;
        const formData = new FormData();

        if (Platform.OS === 'web') {
          const response = await fetch(imageUri);
          const blob = await response.blob();
          formData.append('image', blob, 'outfit.jpg');
        } else {
          // React Native's FormData.append() accepts {uri,type,name} objects at runtime
          // but TypeScript's DOM FormData types only allow string|Blob
          // @ts-expect-error -- React Native FormData file object
          formData.append('image', { uri: imageUri, type: 'image/jpeg', name: 'outfit.jpg' });
        }

        const res = await fetch(`${baseUrl}/api/scan`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error((errBody as { error?: string }).error || 'Analysis failed');
        }

        const result = await res.json();

        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        router.replace({
          pathname: '/result',
          params: { scanId: String((result as { id: number }).id) },
        });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to analyze';
        setError(message);
      }
    };

    uploadAndAnalyze();
  }, [imageUri, token, isDemo]);

  const scanLineStyle = useAnimatedStyle(() => ({
    top: `${scanLineY.value * 100}%`,
  }));

  const photoAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: photoScale.value }],
  }));

  const dotAnimStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
  }));

  const textAnimStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
      <StatusBar style="light" />

      <View style={styles.imageContainer}>
        {imageUri && (
          <Animated.View style={[styles.imageWrapper, photoAnimStyle]}>
            <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
          </Animated.View>
        )}
        <Animated.View style={[styles.scanLine, scanLineStyle]} />
      </View>

      <View style={styles.statusContainer}>
        <Animated.View style={[styles.dot, dotAnimStyle]} />
        <Animated.Text style={[styles.statusText, textAnimStyle]}>{STATUS_TEXTS[statusIndex]}</Animated.Text>
        {isDemo && <Text style={styles.demoNote}>DEMO MODE</Text>}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  imageContainer: {
    flex: 1,
    marginHorizontal: 20,
    marginTop: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  imageWrapper: {
    flex: 1,
  },
  image: {
    flex: 1,
    width: '100%',
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Colors.gold,
    shadowColor: Colors.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  statusContainer: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.gold,
  },
  statusText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 4,
  },
  demoNote: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 9,
    color: Colors.gold,
    letterSpacing: 3,
  },
  errorText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.error,
    textAlign: 'center',
  },
});
