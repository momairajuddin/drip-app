import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Svg, { Polygon, Circle, Line, Polyline } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useGetStyleDna, getGetStyleDnaQueryKey } from '@workspace/api-client-react';
import type { StyleDnaResponse, StyleDnaLocked } from '@workspace/api-client-react';
import { Colors, getTierColor } from '@/constants/colors';
import { useDemo } from '@/context/DemoContext';

const AnimatedPolygon = Animated.createAnimatedComponent(Polygon);

const DEMO_DNA: StyleDnaResponse = {
  unlocked: true,
  totalScans: 12,
  dominantArchetype: 'Avant-Garde Minimalist',
  dominantArchetypePercent: 67,
  avgScores: { fit: 8.2, color: 7.8, coherence: 8.5, trend: 7.4, signature: 9.0 },
  colorPalette: ['#1A1A1A', '#F5F5DC', '#8B4513', '#2F4F4F', '#FFFFFF'],
  scoreTrend: [
    { scanId: 1, score: 6.5, date: '2025-12-01' },
    { scanId: 2, score: 7.2, date: '2025-12-15' },
    { scanId: 3, score: 7.8, date: '2026-01-01' },
    { scanId: 4, score: 8.1, date: '2026-01-15' },
    { scanId: 5, score: 8.7, date: '2026-02-01' },
  ],
  bestScan: {
    id: 5,
    imagePath: '',
    overallScore: 8.7,
    styleArchetype: 'Avant-Garde Minimalist',
    createdAt: '2026-02-01T00:00:00Z',
  },
};

function ScoreTrendChart({ data }: { data: { scanId: number; score: number; date: string }[] }) {
  if (data.length < 2) return null;

  const width = 300;
  const height = 120;
  const paddingX = 20;
  const paddingY = 15;
  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1)) * chartW;
    const y = paddingY + chartH - (d.score / 10) * chartH;
    return { x, y };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View style={trendStyles.container}>
      <Svg width={width} height={height}>
        {[2, 4, 6, 8, 10].map((val) => {
          const y = paddingY + chartH - (val / 10) * chartH;
          return (
            <Line
              key={val}
              x1={paddingX}
              y1={y}
              x2={width - paddingX}
              y2={y}
              stroke={Colors.lightGray}
              strokeWidth={0.5}
              strokeDasharray="4 4"
            />
          );
        })}
        <Polyline
          points={polylinePoints}
          fill="none"
          stroke={Colors.white}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={3} fill={Colors.white} />
        ))}
      </Svg>
    </View>
  );
}

const trendStyles = StyleSheet.create({
  container: {
    marginBottom: 28,
    alignItems: 'center',
  },
});

function AnimatedRadar({ categories }: { categories: { key: string; value: number }[] }) {
  const radarSize = 200;
  const center = radarSize / 2;
  const radius = 80;
  const radarProgress = useSharedValue(0);

  useEffect(() => {
    radarProgress.value = withTiming(1, { duration: 1200, easing: Easing.out(Easing.cubic) });
  }, []);

  const getPoint = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2;
    const r = (value / 10) * radius;
    return { x: center + r * Math.cos(angle), y: center + r * Math.sin(angle) };
  };

  const animatedProps = useAnimatedProps(() => {
    const prog = radarProgress.value;
    const pts = categories.map((c, i) => {
      const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      const r = (c.value / 10) * radius * prog;
      return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
    }).join(' ');
    return { points: pts };
  });

  return (
    <View style={styles.radarContainer}>
      <Svg width={radarSize} height={radarSize}>
        {[0.2, 0.4, 0.6, 0.8, 1.0].map((scale) => {
          const bg = categories.map((_, i) => {
            const p = getPoint(i, scale * 10);
            return `${p.x},${p.y}`;
          }).join(' ');
          return (
            <Polygon
              key={scale}
              points={bg}
              fill="none"
              stroke={Colors.lightGray}
              strokeWidth={0.5}
            />
          );
        })}
        <AnimatedPolygon
          animatedProps={animatedProps}
          fill="rgba(255,255,255,0.08)"
          stroke={Colors.white}
          strokeWidth={1.5}
        />
        {categories.map((c, i) => {
          const p = getPoint(i, c.value);
          return <Circle key={i} cx={p.x} cy={p.y} r={3} fill={Colors.white} />;
        })}
      </Svg>
      <View style={styles.radarLabels}>
        {categories.map((c, i) => {
          const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
          const labelR = radius + 24;
          const lx = center + labelR * Math.cos(angle);
          const ly = center + labelR * Math.sin(angle);
          return (
            <Text
              key={c.key}
              style={[
                styles.radarLabel,
                {
                  position: 'absolute',
                  left: lx - 30,
                  top: ly - 8,
                  width: 60,
                  textAlign: 'center',
                },
              ]}
            >
              {c.key.toUpperCase()}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

export default function StyleDnaScreen() {
  const insets = useSafeAreaInsets();
  const { data, isLoading, error: queryError } = useGetStyleDna({
    query: {
      queryKey: getGetStyleDnaQueryKey(),
      retry: (failureCount, error) => {
        const errAny = error as { status?: number };
        if (errAny.status === 403) return false;
        return failureCount < 3;
      },
    },
  });
  const { isDemo } = useDemo();
  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  const lockedPayload = React.useMemo<StyleDnaLocked | null>(() => {
    if (!queryError) return null;
    const errAny = queryError as { status?: number; data?: StyleDnaLocked };
    const is403 = errAny.status === 403;
    if (!is403) return null;
    try {
      const body = errAny.data;
      if (body && typeof body === 'object' && 'scansNeeded' in body) {
        return body as StyleDnaLocked;
      }
    } catch {}
    return { unlocked: false, totalScans: 0, scansNeeded: 5 };
  }, [queryError]);

  if (isLoading && !isDemo) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
        <ActivityIndicator color={Colors.white} style={{ marginTop: 40 }} />
      </View>
    );
  }

  const resolvedData = isDemo ? DEMO_DNA : data;
  const isUnlocked = isDemo || (resolvedData && 'dominantArchetype' in (resolvedData as object));

  if (!isUnlocked) {
    const locked = lockedPayload ?? (resolvedData as StyleDnaLocked | undefined);
    const scansNeeded = locked?.scansNeeded ?? 5;
    const totalScans = locked?.totalScans ?? 0;
    const progress = totalScans / 5;

    return (
      <View style={[styles.container, styles.lockedContainer, { paddingTop: insets.top + webTopPadding }]}>
        <View style={styles.lockedContent}>
          <Feather name="lock" size={40} color={Colors.textMuted} />
          <Text style={styles.lockedTitle}>STYLE DNA</Text>
          <Text style={styles.lockedSubtitle}>LOCKED</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={styles.lockedInfo}>
            {totalScans}/5 SCANS COMPLETED
          </Text>
          <Text style={styles.lockedHint}>
            Complete {scansNeeded} more {scansNeeded === 1 ? 'scan' : 'scans'} to unlock your Style DNA profile
          </Text>
        </View>
      </View>
    );
  }

  const dna = resolvedData as StyleDnaResponse;
  const avgScores = dna.avgScores;

  const categories = [
    { key: 'fit', value: avgScores.fit },
    { key: 'color', value: avgScores.color },
    { key: 'coherence', value: avgScores.coherence },
    { key: 'trend', value: avgScores.trend },
    { key: 'signature', value: avgScores.signature },
  ];

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top + webTopPadding }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={styles.header}>STYLE DNA</Text>
        {isDemo && <Text style={styles.demoBadge}>DEMO</Text>}
      </View>

      <View style={styles.archetypeSection}>
        <Text style={styles.archetypeLabel}>DOMINANT ARCHETYPE</Text>
        <Text style={styles.archetypeName}>{dna.dominantArchetype}</Text>
        <Text style={styles.archetypePercent}>{dna.dominantArchetypePercent}% OF YOUR SCANS</Text>
      </View>

      <AnimatedRadar categories={categories} />

      {dna.scoreTrend.length >= 2 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SCORE TREND</Text>
          <ScoreTrendChart data={dna.scoreTrend} />
        </View>
      )}

      {dna.colorPalette.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>YOUR PALETTE</Text>
          <View style={styles.paletteRow}>
            {dna.colorPalette.map((color, i) => (
              <View key={i} style={styles.paletteItem}>
                <View style={[styles.paletteCircle, { backgroundColor: color }]} />
                <Text style={styles.paletteLabel}>{color}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {dna.bestScan && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>BEST FIT EVER</Text>
          <View style={styles.bestScanCard}>
            <Text style={[styles.bestScore, { color: getTierColor(dna.bestScan.overallScore) }]}>
              {dna.bestScan.overallScore}
            </Text>
            <Text style={styles.bestArchetype}>{dna.bestScan.styleArchetype}</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  lockedContainer: {
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  header: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
    color: Colors.white,
    letterSpacing: 4,
  },
  demoBadge: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 9,
    color: Colors.accentSoft,
    letterSpacing: 2,
    borderWidth: 1,
    borderColor: Colors.accentSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  lockedContent: {
    alignItems: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  lockedTitle: {
    fontFamily: 'Syne_700Bold',
    fontSize: 36,
    color: Colors.white,
    letterSpacing: 4,
    marginTop: 16,
  },
  lockedSubtitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: Colors.textMuted,
    letterSpacing: 6,
  },
  progressBar: {
    width: '100%',
    height: 3,
    backgroundColor: Colors.lightGray,
    marginTop: 24,
  },
  progressFill: {
    height: 3,
    backgroundColor: Colors.white,
  },
  lockedInfo: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 3,
  },
  lockedHint: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  archetypeSection: {
    alignItems: 'center',
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 24,
  },
  archetypeLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  archetypeName: {
    fontFamily: 'Syne_700Bold',
    fontSize: 28,
    color: Colors.white,
    marginTop: 8,
  },
  archetypePercent: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 2,
    marginTop: 4,
  },
  radarContainer: {
    alignItems: 'center',
    marginBottom: 32,
    height: 240,
    justifyContent: 'center',
  },
  radarLabels: {
    position: 'absolute',
    width: 200,
    height: 200,
  },
  radarLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 8,
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 14,
  },
  paletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  paletteItem: {
    alignItems: 'center',
    gap: 6,
  },
  paletteCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  paletteLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 9,
    color: Colors.textMuted,
  },
  bestScanCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    alignItems: 'center',
  },
  bestScore: {
    fontFamily: 'Syne_700Bold',
    fontSize: 48,
  },
  bestArchetype: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: Colors.textSecondary,
    letterSpacing: 2,
    marginTop: 4,
  },
});
