import React, { useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Platform, Image } from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { Colors, getTierColor, getTierLabel } from '@/constants/colors';
import type { ScanResultScores, CelebrityMatch } from '@workspace/api-client-react';

interface ShareCardProps {
  score: number;
  archetype?: string;
  vibeTags?: string[];
  scores?: ScanResultScores;
  celebrityMatch?: CelebrityMatch;
  photoUri?: string | null;
}

export function ShareCard({ score, archetype, vibeTags, scores, celebrityMatch, photoUri }: ShareCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.logo}>DRIP<Text style={styles.dot}>.</Text></Text>
      </View>

      {photoUri && (
        <View style={styles.photoContainer}>
          <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="cover" />
        </View>
      )}

      <View style={[styles.scoreSection, { borderColor: getTierColor(score) }]}>
        <Text style={[styles.scoreNum, { color: getTierColor(score) }]}>
          {score.toFixed(1)}
        </Text>
        <Text style={[styles.tierLabel, { color: getTierColor(score) }]}>
          {getTierLabel(score)}
        </Text>
        {archetype && <Text style={styles.archetype}>{archetype}</Text>}
      </View>

      {scores && (
        <View style={styles.breakdown}>
          {[
            { label: 'FIT', val: scores.fit.score },
            { label: 'COLOR', val: scores.color.score },
            { label: 'COHERENCE', val: scores.style_coherence.score },
            { label: 'TREND', val: scores.trend_alignment.score },
            { label: 'SIGNATURE', val: scores.signature_factor.score },
          ].map((item) => (
            <View key={item.label} style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>{item.label}</Text>
              <Text style={[styles.breakdownVal, { color: getTierColor(item.val) }]}>
                {item.val}
              </Text>
            </View>
          ))}
        </View>
      )}

      {vibeTags && vibeTags.length > 0 && (
        <View style={styles.tagsRow}>
          {vibeTags.slice(0, 4).map((tag, i) => (
            <Text key={i} style={styles.tag}>#{tag.toUpperCase()}</Text>
          ))}
        </View>
      )}

      {celebrityMatch && (
        <Text style={styles.celeb}>Style twin: {celebrityMatch.name}</Text>
      )}

      <Text style={styles.footer}>Rated by DRIP.</Text>
    </View>
  );
}

interface ShareCardCaptureProps extends ShareCardProps {
  onCapture: (uri: string) => void;
}

export function ShareCardCapture({ onCapture, ...props }: ShareCardCaptureProps) {
  const viewShotRef = useRef<ViewShot>(null);

  const capture = useCallback(async () => {
    if (viewShotRef.current?.capture) {
      const uri = await viewShotRef.current.capture();
      onCapture(uri);
    }
  }, [onCapture]);

  React.useEffect(() => {
    const timer = setTimeout(capture, 100);
    return () => clearTimeout(timer);
  }, [capture]);

  return (
    <View style={styles.offscreen}>
      <ViewShot
        ref={viewShotRef}
        options={{ format: 'png', quality: 1, width: 1080, height: 1350 }}
      >
        <ShareCard {...props} />
      </ViewShot>
    </View>
  );
}

export async function shareImage(uri: string) {
  if (Platform.OS === 'web') {
    return;
  }
  const available = await Sharing.isAvailableAsync();
  if (available) {
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your DRIP score' });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }
}

const styles = StyleSheet.create({
  offscreen: {
    position: 'absolute',
    left: -9999,
    top: -9999,
  },
  card: {
    width: 1080,
    height: 1350,
    backgroundColor: Colors.black,
    padding: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 40,
  },
  logo: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 72,
    color: Colors.white,
    letterSpacing: 12,
  },
  dot: {
    color: Colors.gold,
  },
  photoContainer: {
    width: 400,
    height: 400,
    marginBottom: 40,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  scoreSection: {
    borderWidth: 2,
    paddingVertical: 36,
    paddingHorizontal: 80,
    alignItems: 'center',
    marginBottom: 36,
  },
  scoreNum: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 120,
    lineHeight: 130,
  },
  tierLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 24,
    letterSpacing: 8,
    marginTop: 8,
  },
  archetype: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 20,
    color: Colors.textSecondary,
    letterSpacing: 4,
    marginTop: 16,
  },
  breakdown: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 36,
  },
  breakdownItem: {
    alignItems: 'center',
    gap: 4,
  },
  breakdownLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  breakdownVal: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 28,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 36,
  },
  tag: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  celeb: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 18,
    color: Colors.gold,
    marginBottom: 36,
  },
  footer: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: Colors.textMuted,
    letterSpacing: 4,
    position: 'absolute',
    bottom: 60,
  },
});
