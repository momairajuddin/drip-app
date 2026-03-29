import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, Platform, TouchableOpacity } from 'react-native';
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
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { getListScansQueryKey, getGetMeQueryKey, getGetStyleDnaQueryKey } from '@workspace/api-client-react';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { useDemo } from '@/context/DemoContext';
import { uploadScan, DuplicateScanError } from '@/lib/api';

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
  const queryClient = useQueryClient();
  const [statusIndex, setStatusIndex] = useState(0);
  const [error, setError] = useState('');
  const [duplicateScanId, setDuplicateScanId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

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
    if (uploading) return;

    const uploadAndAnalyze = async () => {
      setUploading(true);
      try {
        const result = await uploadScan(imageUri);

        queryClient.invalidateQueries({ queryKey: getListScansQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStyleDnaQueryKey() });

        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        router.replace({
          pathname: '/result',
          params: { scanId: String(result.id) },
        });
      } catch (err: unknown) {
        setUploading(false);
        if (err instanceof DuplicateScanError) {
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
          setDuplicateScanId(err.existingScanId);
          setError("You've already scanned this outfit");
          return;
        }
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

      <TouchableOpacity
        style={[styles.closeBtn, { top: insets.top + webTopPadding + 8 }]}
        onPress={() => router.replace('/(tabs)')}
        activeOpacity={0.7}
      >
        <Feather name="x" size={22} color={Colors.white} />
      </TouchableOpacity>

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
        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            {duplicateScanId ? (
              <>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => {
                    router.replace({
                      pathname: '/result',
                      params: { scanId: String(duplicateScanId) },
                    });
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.retryText}>VIEW EXISTING RESULT</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.back()}
                  activeOpacity={0.7}
                >
                  <Text style={styles.backText}>GO BACK</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => {
                    setError('');
                    setUploading(false);
                    if (imageUri && token) {
                      const retry = async () => {
                        setUploading(true);
                        try {
                          const result = await uploadScan(imageUri);
                          queryClient.invalidateQueries({ queryKey: getListScansQueryKey() });
                          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
                          queryClient.invalidateQueries({ queryKey: getGetStyleDnaQueryKey() });
                          if (Platform.OS !== 'web') {
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                          }
                          router.replace({
                            pathname: '/result',
                            params: { scanId: String(result.id) },
                          });
                        } catch (err: unknown) {
                          setUploading(false);
                          if (err instanceof DuplicateScanError) {
                            if (Platform.OS !== 'web') {
                              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                            }
                            setDuplicateScanId(err.existingScanId);
                            setError("You've already scanned this outfit");
                            return;
                          }
                          const message = err instanceof Error ? err.message : 'Failed to analyze';
                          setError(message);
                        }
                      };
                      retry();
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.retryText}>TRY AGAIN</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.back()}
                  activeOpacity={0.7}
                >
                  <Text style={styles.backText}>GO BACK</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  closeBtn: {
    position: 'absolute',
    top: 0,
    right: 16,
    zIndex: 10,
    padding: 8,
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
    backgroundColor: Colors.white,
    shadowColor: Colors.white,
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
    backgroundColor: Colors.white,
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
    color: Colors.accentSoft,
    letterSpacing: 3,
  },
  errorContainer: {
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.error,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: Colors.white,
    paddingVertical: 10,
    paddingHorizontal: 32,
  },
  retryText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: Colors.black,
    letterSpacing: 3,
  },
  backText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
});
