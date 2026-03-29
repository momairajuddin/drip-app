import React, { useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { Colors, getTierColor, getTierLabel } from '@/constants/colors';

interface ShareCardProps {
  score: number;
  archetype?: string;
  vibeTags?: string[];
  scores?: {
    fit?: { score: number };
    color?: { score: number };
    style_coherence?: { score: number };
    trend_alignment?: { score: number };
    signature_factor?: { score: number };
  };
  celebrityMatch?: { name: string };
}

export function ShareCard({ score, archetype, vibeTags, scores, celebrityMatch }: ShareCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.logo}>DRIP<Text style={styles.dot}>.</Text></Text>
      </View>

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
            { label: 'FIT', val: scores.fit?.score ?? 0 },
            { label: 'COLOR', val: scores.color?.score ?? 0 },
            { label: 'COHERENCE', val: scores.style_coherence?.score ?? 0 },
            { label: 'TREND', val: scores.trend_alignment?.score ?? 0 },
            { label: 'SIGNATURE', val: scores.signature_factor?.score ?? 0 },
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
            <Text key={i} style={styles.tag}>#{String(tag).toUpperCase()}</Text>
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
    marginBottom: 60,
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
  scoreSection: {
    borderWidth: 2,
    paddingVertical: 48,
    paddingHorizontal: 80,
    alignItems: 'center',
    marginBottom: 48,
  },
  scoreNum: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 144,
    lineHeight: 160,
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
