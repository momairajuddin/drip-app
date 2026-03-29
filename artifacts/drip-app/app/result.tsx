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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import { useGetScan, useGetSimilarOutfits } from '@workspace/api-client-react';
import { Colors, getTierColor, getTierLabel } from '@/constants/colors';
import { ScoreDisplay } from '@/components/ScoreDisplay';
import { CategoryBar } from '@/components/CategoryBar';
import { ShareCardCapture, shareImage } from '@/components/ShareCard';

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
      <Text style={ringStyles.label}>{String(label).toUpperCase()}</Text>
    </View>
  );
}

const ringStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
  },
  score: {
    fontFamily: 'CormorantGaramond_700Bold',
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
  const { scanId } = useLocalSearchParams<{ scanId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const id = parseInt(scanId ?? '0', 10);
  const [shareCardUri, setShareCardUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const { data: scan, isLoading } = useGetScan(id, { query: { enabled: id > 0 } });
  const { data: similar } = useGetSimilarOutfits(id, { query: { enabled: id > 0 } });

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  if (isLoading || !scan) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
        <StatusBar style="light" />
        <ActivityIndicator color={Colors.white} style={{ marginTop: 60 }} />
      </View>
    );
  }

  const scanData = scan as {
    overallScore: number;
    imageUrl?: string;
    styleArchetype?: string;
    archetypeDescription?: string;
    vibeTags?: string[];
    scores?: {
      fit?: { score: number; detail?: string };
      color?: { score: number; detail?: string };
      style_coherence?: { score: number; detail?: string };
      trend_alignment?: { score: number; detail?: string };
      signature_factor?: { score: number; detail?: string };
    };
    bestElement?: string;
    weakestElement?: string;
    occasionMatch?: { occasion: string; score: number }[];
    upgrades?: { item: string; swap?: string; withItem?: string; scoreBoost?: string; priceRange?: string; searchQuery?: string }[];
    celebrityMatch?: { name: string; similarity?: string; reason?: string };
  };

  const tierColor = getTierColor(scanData.overallScore);
  const scores = scanData.scores ?? {};
  const similarList = Array.isArray(similar) ? similar : [];

  const handleShare = async () => {
    if (Platform.OS === 'web') {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      return;
    }
    setIsCapturing(true);
  };

  const onShareCardCaptured = useCallback(async (uri: string) => {
    setIsCapturing(false);
    setShareCardUri(uri);
    await shareImage(uri);
  }, []);

  const imageUrl = scanData.imageUrl
    ? `https://${process.env.EXPO_PUBLIC_DOMAIN}${scanData.imageUrl}`
    : null;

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
          {scanData.styleArchetype && (
            <Text style={styles.archetype}>{scanData.styleArchetype}</Text>
          )}
          {scanData.archetypeDescription && (
            <Text style={styles.archetypeDesc}>{scanData.archetypeDescription}</Text>
          )}
          {scanData.vibeTags && scanData.vibeTags.length > 0 && (
            <View style={styles.tagsRow}>
              {scanData.vibeTags.slice(0, 4).map((tag, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{String(tag).toUpperCase()}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>BREAKDOWN</Text>
          <CategoryBar label="Fit" score={scores.fit?.score ?? 0} detail={scores.fit?.detail} delay={0} />
          <CategoryBar label="Color" score={scores.color?.score ?? 0} detail={scores.color?.detail} delay={100} />
          <CategoryBar label="Coherence" score={scores.style_coherence?.score ?? 0} detail={scores.style_coherence?.detail} delay={200} />
          <CategoryBar label="Trend" score={scores.trend_alignment?.score ?? 0} detail={scores.trend_alignment?.detail} delay={300} />
          <CategoryBar label="Signature" score={scores.signature_factor?.score ?? 0} detail={scores.signature_factor?.detail} delay={400} />
        </View>

        {(scanData.bestElement || scanData.weakestElement) && (
          <View style={styles.section}>
            <View style={styles.strengthsRow}>
              {scanData.bestElement && (
                <View style={[styles.strengthCard, { borderColor: Colors.gold }]}>
                  <Text style={styles.strengthLabel}>STRONGEST</Text>
                  <Text style={styles.strengthText}>{scanData.bestElement}</Text>
                </View>
              )}
              {scanData.weakestElement && (
                <View style={[styles.strengthCard, { borderColor: Colors.steel }]}>
                  <Text style={styles.strengthLabel}>WEAKEST</Text>
                  <Text style={styles.strengthText}>{scanData.weakestElement}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {scanData.occasionMatch && scanData.occasionMatch.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>OCCASION MATCH</Text>
            <View style={styles.occasionRow}>
              {scanData.occasionMatch.slice(0, 3).map((occ, i) => (
                <OccasionRing key={i} score={occ.score} label={occ.occasion} />
              ))}
            </View>
          </View>
        )}

        {scanData.upgrades && scanData.upgrades.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>UPGRADES</Text>
            {scanData.upgrades.slice(0, 3).map((upgrade, i) => (
              <View key={i} style={styles.upgradeCard}>
                <Text style={styles.upgradeItem}>{upgrade.item}</Text>
                {upgrade.swap && (
                  <Text style={styles.upgradeSwap}>
                    Swap: {upgrade.swap} {upgrade.withItem ? `→ ${upgrade.withItem}` : ''}
                  </Text>
                )}
                <View style={styles.upgradeFooter}>
                  {upgrade.priceRange && (
                    <Text style={styles.upgradePrice}>{upgrade.priceRange}</Text>
                  )}
                  {upgrade.scoreBoost && (
                    <Text style={styles.upgradeBoost}>+{upgrade.scoreBoost}</Text>
                  )}
                </View>
                {upgrade.searchQuery && (
                  <TouchableOpacity
                    style={styles.shopBtn}
                    onPress={() => Linking.openURL(`https://www.google.com/search?tbm=shop&q=${encodeURIComponent(upgrade.searchQuery ?? '')}`)}
                  >
                    <Feather name="shopping-bag" size={12} color={Colors.gold} />
                    <Text style={styles.shopBtnText}>SHOP</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {similarList.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>SIMILAR DRIP</Text>
            <View style={styles.similarGrid}>
              {similarList.slice(0, 6).map((outfit: { id: number; description?: string; styleArchetype?: string; tags?: string[] }, i: number) => (
                <View key={outfit.id ?? i} style={styles.similarItem}>
                  <View style={styles.similarThumb}>
                    <Feather name="image" size={20} color={Colors.textMuted} />
                  </View>
                  <Text style={styles.similarLabel} numberOfLines={1}>
                    {outfit.styleArchetype ?? 'Style'}
                  </Text>
                  {outfit.description && (
                    <Text style={styles.similarDesc} numberOfLines={2}>
                      {outfit.description}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {scanData.celebrityMatch && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>CELEBRITY STYLE TWIN</Text>
            <View style={styles.celebCard}>
              <Feather name="star" size={24} color={Colors.gold} />
              <Text style={styles.celebName}>{scanData.celebrityMatch.name}</Text>
              {scanData.celebrityMatch.similarity && (
                <Text style={styles.celebSimilarity}>{scanData.celebrityMatch.similarity} MATCH</Text>
              )}
              {scanData.celebrityMatch.reason && (
                <Text style={styles.celebReason}>{scanData.celebrityMatch.reason}</Text>
              )}
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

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
    height: 200,
    marginBottom: 20,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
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
    color: Colors.gold,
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
    color: Colors.gold,
    letterSpacing: 2,
  },
  similarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  similarItem: {
    width: '31%',
  },
  similarThumb: {
    aspectRatio: 3 / 4,
    backgroundColor: Colors.darkGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  similarLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  similarDesc: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 2,
    lineHeight: 12,
  },
  celebCard: {
    borderWidth: 1,
    borderColor: Colors.gold,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  celebName: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 24,
    color: Colors.gold,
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
});
