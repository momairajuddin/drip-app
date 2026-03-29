import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import {
  useGetScan,
  getGetScanQueryKey,
  useGetSimilarOutfits,
  getGetSimilarOutfitsQueryKey,
} from '@workspace/api-client-react';
import type { ScanResult } from '@workspace/api-client-react';
import { Colors, getTierColor, getTierLabel } from '@/constants/colors';
import { ScoreDisplay } from '@/components/ScoreDisplay';
import { CategoryBar } from '@/components/CategoryBar';
import { ShareCardCapture, shareImage } from '@/components/ShareCard';
import { getImageUrl } from '@/lib/api';

function OccasionRing({ score, label }: { score: number; label: string }) {
  const size = 60;
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 10) * circumference;
  const tierColor = getTierColor(score);

  return (
    <View style={ringStyles.container}>
      <Svg width={size} height={size}>
        <SvgCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={Colors.lightGray}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <SvgCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={tierColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${progress} ${circumference - progress}`}
          strokeDashoffset={circumference / 4}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={[ringStyles.score, { color: tierColor }]}>{score}</Text>
      <Text style={ringStyles.label}>{label.toUpperCase()}</Text>
    </View>
  );
}

const ringStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
  },
  score: {
    fontFamily: 'Syne_700Bold',
    fontSize: 18,
    position: 'absolute',
    top: 18,
  },
  label: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 8,
    color: Colors.textMuted,
    letterSpacing: 1,
    marginTop: 6,
  },
});

export default function ResultScreen() {
  const { scanId, demoResult } = useLocalSearchParams<{ scanId: string; demoResult?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const id = parseInt(scanId ?? '0', 10);
  const [isCapturing, setIsCapturing] = useState(false);
  const flashOpacity = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
  }));

  const parsedDemo = demoResult ? JSON.parse(demoResult) as ScanResult : null;
  const isRealScan = id > 0 && !parsedDemo;

  const { data: scan, isLoading } = useGetScan(id, {
    query: { queryKey: getGetScanQueryKey(id), enabled: isRealScan },
  });

  const { data: similarOutfits } = useGetSimilarOutfits(id, {
    query: { queryKey: getGetSimilarOutfitsQueryKey(id), enabled: isRealScan },
  });

  const onShareCardCaptured = useCallback(async (uri: string) => {
    setIsCapturing(false);
    await shareImage(uri);
  }, []);

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  const resolvedScan = parsedDemo ?? scan;

  if (!parsedDemo && (isLoading || !resolvedScan)) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
        <StatusBar style="light" />
        <ActivityIndicator color={Colors.white} style={{ marginTop: 60 }} />
      </View>
    );
  }

  if (!resolvedScan) return null;

  const scanData = resolvedScan as ScanResult;
  const tierColor = getTierColor(scanData.overallScore);
  const scores = scanData.scores;

  const occasionEntries: { label: string; score: number }[] = scanData.occasionMatch
    ? [
        { label: 'Casual', score: scanData.occasionMatch.casual },
        { label: 'Date', score: scanData.occasionMatch.date },
        { label: 'Work', score: scanData.occasionMatch.work },
        { label: 'Formal', score: scanData.occasionMatch.formal },
        { label: 'Street', score: scanData.occasionMatch.street },
      ].filter((e) => e.score > 0).slice(0, 3)
    : [];

  const handleShare = async () => {
    if (Platform.OS === 'web') {
      return;
    }
    flashOpacity.value = withSequence(
      withTiming(1, { duration: 100 }),
      withTiming(0, { duration: 300 })
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTimeout(() => setIsCapturing(true), 150);
  };

  const imageUrl = scanData.imagePath ? getImageUrl(scanData.imagePath) : null;

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
      <StatusBar style="light" />

      {isCapturing && (
        <ShareCardCapture
          score={scanData.overallScore}
          archetype={scanData.styleArchetype}
          vibeTags={scanData.vibeTags}
          scores={scanData.scores}
          celebrityMatch={scanData.celebrityMatch}
          photoUri={imageUrl}
          onCapture={onShareCardCaptured}
        />
      )}

      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>RESULT</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {imageUrl && (
          <View style={styles.photoContainer}>
            <Image source={{ uri: imageUrl }} style={styles.photo} resizeMode="cover" />
          </View>
        )}

        <View style={[styles.scoreCard, { borderColor: tierColor }]}>
          <ScoreDisplay score={scanData.overallScore} size="large" animated={true} />
          <Text style={styles.archetype}>{scanData.styleArchetype}</Text>
          {scanData.archetypeDescription ? (
            <Text style={styles.archetypeDesc}>{scanData.archetypeDescription}</Text>
          ) : null}
          {scanData.vibeTags.length > 0 && (
            <View style={styles.tagsRow}>
              {scanData.vibeTags.slice(0, 4).map((tag, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{tag.toUpperCase()}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>BREAKDOWN</Text>
          <CategoryBar label="Fit" score={scores.fit.score} detail={scores.fit.detail} delay={0} />
          <CategoryBar label="Color" score={scores.color.score} detail={scores.color.detail} delay={100} />
          <CategoryBar label="Coherence" score={scores.style_coherence.score} detail={scores.style_coherence.detail} delay={200} />
          <CategoryBar label="Trend" score={scores.trend_alignment.score} detail={scores.trend_alignment.detail} delay={300} />
          <CategoryBar label="Signature" score={scores.signature_factor.score} detail={scores.signature_factor.detail} delay={400} />
        </View>

        <View style={styles.section}>
          <View style={styles.strengthsRow}>
            <View style={[styles.strengthCard, { borderColor: Colors.white }]}>
              <Text style={styles.strengthLabel}>STRONGEST</Text>
              <Text style={styles.strengthText}>{scanData.bestElement}</Text>
            </View>
            <View style={[styles.strengthCard, { borderColor: Colors.steel }]}>
              <Text style={styles.strengthLabel}>WEAKEST</Text>
              <Text style={styles.strengthText}>{scanData.weakestElement}</Text>
            </View>
          </View>
        </View>

        {occasionEntries.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>OCCASION MATCH</Text>
            <View style={styles.occasionRow}>
              {occasionEntries.map((occ, i) => (
                <OccasionRing key={i} score={occ.score} label={occ.label} />
              ))}
            </View>
          </View>
        )}

        {scanData.upgrades.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>UPGRADES</Text>
            {scanData.upgrades.slice(0, 3).map((upgrade, i) => (
              <View key={i} style={styles.upgradeCard}>
                <Text style={styles.upgradeItem}>{upgrade.swap}</Text>
                <Text style={styles.upgradeSwap}>
                  Replace with: {upgrade.with}
                </Text>
                <View style={styles.upgradeFooter}>
                  <Text style={styles.upgradePrice}>{upgrade.price_range}</Text>
                  <Text style={styles.upgradeBoost}>+{upgrade.score_increase}</Text>
                </View>
                <TouchableOpacity
                  style={styles.shopBtn}
                  onPress={() => Linking.openURL(`https://www.google.com/search?tbm=shop&q=${encodeURIComponent(upgrade.search_query)}`)}
                >
                  <Feather name="shopping-bag" size={12} color={Colors.white} />
                  <Text style={styles.shopBtnText}>SHOP</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {similarOutfits && similarOutfits.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>SIMILAR DRIP</Text>
            <View style={styles.similarGrid}>
              {similarOutfits.slice(0, 4).map((outfit, i) => (
                <View key={outfit.id ?? i} style={styles.similarImageCard}>
                  <Image
                    source={{ uri: outfit.imageUrl }}
                    style={styles.similarImage}
                    resizeMode="cover"
                  />
                  <Text style={styles.similarImageLabel} numberOfLines={1}>
                    {outfit.styleArchetype.toUpperCase()}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CELEBRITY STYLE TWIN</Text>
          <View style={styles.celebCard}>
            <Feather name="star" size={24} color={Colors.white} />
            <Text style={styles.celebName}>{scanData.celebrityMatch.name}</Text>
            <Text style={styles.celebSimilarity}>{scanData.celebrityMatch.match_percent}% MATCH</Text>
            <Text style={styles.celebReason}>{scanData.celebrityMatch.why}</Text>
            {scanData.celebrityImageUrl ? (
              <Image
                source={{ uri: scanData.celebrityImageUrl }}
                style={styles.celebImage}
                resizeMode="cover"
              />
            ) : null}
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <Animated.View
        style={[styles.flashOverlay, flashStyle]}
        pointerEvents="none"
      />

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 12 }]}>
        <TouchableOpacity
          style={styles.scanAgainBtn}
          onPress={() => router.replace('/(tabs)')}
          activeOpacity={0.7}
        >
          <Text style={styles.scanAgainText}>SCAN AGAIN</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.shareBtn}
          onPress={handleShare}
          activeOpacity={0.7}
        >
          <Feather name="share" size={18} color={Colors.black} />
          <Text style={styles.shareBtnText}>SHARE</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    padding: 8,
  },
  topTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  photoContainer: {
    height: 360,
    marginBottom: 24,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
  },
  scoreCard: {
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginBottom: 28,
  },
  archetype: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
    color: Colors.white,
    letterSpacing: 3,
    marginTop: 12,
  },
  archetypeDesc: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 14,
    justifyContent: 'center',
  },
  tag: {
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 9,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 16,
  },
  strengthsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  strengthCard: {
    flex: 1,
    borderWidth: 1,
    padding: 14,
  },
  strengthLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 9,
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 6,
  },
  strengthText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: Colors.white,
    lineHeight: 18,
  },
  occasionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  upgradeCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 10,
  },
  upgradeItem: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
    color: Colors.white,
    marginBottom: 4,
  },
  upgradeSwap: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  upgradeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  upgradePrice: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: Colors.textMuted,
  },
  upgradeBoost: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.white,
  },
  shopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  shopBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: Colors.white,
    letterSpacing: 2,
  },
  similarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  similarImageCard: {
    flexBasis: '47%',
    flexGrow: 0,
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  similarImage: {
    height: 180,
  },
  similarImageLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 9,
    color: Colors.textMuted,
    letterSpacing: 2,
    paddingHorizontal: 8,
    paddingVertical: 6,
    textAlign: 'center',
  },
  celebCard: {
    borderWidth: 1,
    borderColor: Colors.white,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  celebName: {
    fontFamily: 'Syne_700Bold',
    fontSize: 24,
    color: Colors.white,
  },
  celebSimilarity: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  celebReason: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  celebImage: {
    width: '100%',
    height: 280,
    marginTop: 12,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: Colors.black,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  scanAgainBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.white,
    paddingVertical: 14,
    alignItems: 'center',
  },
  scanAgainText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: Colors.white,
    letterSpacing: 3,
  },
  shareBtn: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  shareBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: Colors.black,
    letterSpacing: 3,
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.white,
    zIndex: 999,
  },
});
