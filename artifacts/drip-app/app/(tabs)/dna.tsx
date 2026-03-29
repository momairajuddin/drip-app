import React from 'react';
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
import { useGetStyleDna } from '@workspace/api-client-react';
import { Colors, getTierColor } from '@/constants/colors';

function ScoreTrendChart({ data }: { data: { scanId: number; score: number; date: string }[] }) {
  if (!data || data.length < 2) return null;

  const width = 300;
  const height = 120;
  const paddingX = 20;
  const paddingY = 15;
  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;

  const maxScore = 10;
  const minScore = 0;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1)) * chartW;
    const y = paddingY + chartH - ((d.score - minScore) / (maxScore - minScore)) * chartH;
    return { x, y, score: d.score };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View style={trendStyles.container}>
      <Svg width={width} height={height}>
        {[2, 4, 6, 8, 10].map((val) => {
          const y = paddingY + chartH - ((val - minScore) / (maxScore - minScore)) * chartH;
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
          stroke={Colors.gold}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p, i) => (
          <Circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={3}
            fill={Colors.gold}
          />
        ))}
      </Svg>
      <View style={trendStyles.labels}>
        <Text style={trendStyles.label}>0</Text>
        <Text style={trendStyles.label}>5</Text>
        <Text style={trendStyles.label}>10</Text>
      </View>
    </View>
  );
}

const trendStyles = StyleSheet.create({
  container: {
    marginBottom: 28,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  label: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 9,
    color: Colors.textMuted,
  },
});

export default function StyleDnaScreen() {
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useGetStyleDna();
  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  const dna = data as {
    unlocked?: boolean;
    totalScans?: number;
    scansNeeded?: number;
    dominantArchetype?: string;
    dominantArchetypePercent?: number;
    avgScores?: { fit: number; color: number; coherence: number; trend: number; signature: number };
    colorPalette?: string[];
    scoreTrend?: { scanId: number; score: number; date: string }[];
    bestScan?: { id: number; overallScore: number; styleArchetype?: string };
    archetypeDistribution?: { archetype: string; count: number; percent: number }[];
  } | undefined;

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
        <ActivityIndicator color={Colors.white} style={{ marginTop: 40 }} />
      </View>
    );
  }

  if (!dna?.unlocked) {
    const scansNeeded = dna?.scansNeeded ?? 5;
    const totalScans = dna?.totalScans ?? 0;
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

  const avgScores = dna.avgScores ?? { fit: 0, color: 0, coherence: 0, trend: 0, signature: 0 };

  const radarSize = 200;
  const center = radarSize / 2;
  const radius = 80;
  const categories = [
    { key: 'fit', value: avgScores.fit },
    { key: 'color', value: avgScores.color },
    { key: 'coherence', value: avgScores.coherence },
    { key: 'trend', value: avgScores.trend },
    { key: 'signature', value: avgScores.signature },
  ];

  const getPoint = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2;
    const r = (value / 10) * radius;
    return { x: center + r * Math.cos(angle), y: center + r * Math.sin(angle) };
  };

  const points = categories.map((c, i) => getPoint(i, c.value));
  const polygonPoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top + webTopPadding }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.header}>STYLE DNA</Text>

      <View style={styles.archetypeSection}>
        <Text style={styles.archetypeLabel}>DOMINANT ARCHETYPE</Text>
        <Text style={styles.archetypeName}>{dna.dominantArchetype}</Text>
        <Text style={styles.archetypePercent}>{dna.dominantArchetypePercent}% OF YOUR SCANS</Text>
      </View>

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
          <Polygon
            points={polygonPoints}
            fill="rgba(201,168,76,0.15)"
            stroke={Colors.gold}
            strokeWidth={1.5}
          />
          {points.map((p, i) => (
            <Circle key={i} cx={p.x} cy={p.y} r={3} fill={Colors.gold} />
          ))}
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

      {dna.scoreTrend && dna.scoreTrend.length >= 2 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SCORE TREND</Text>
          <ScoreTrendChart data={dna.scoreTrend} />
        </View>
      )}

      {dna.archetypeDistribution && dna.archetypeDistribution.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ARCHETYPE BREAKDOWN</Text>
          {dna.archetypeDistribution.map((arch, i) => (
            <View key={i} style={styles.archDistItem}>
              <View style={styles.archDistHeader}>
                <Text style={styles.archDistName}>{arch.archetype}</Text>
                <Text style={styles.archDistPercent}>{arch.percent}%</Text>
              </View>
              <View style={styles.archDistBar}>
                <View style={[styles.archDistFill, { width: `${arch.percent}%` }]} />
              </View>
            </View>
          ))}
        </View>
      )}

      {dna.colorPalette && dna.colorPalette.length > 0 && (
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
  header: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
    color: Colors.white,
    letterSpacing: 4,
    paddingVertical: 16,
  },
  lockedContent: {
    alignItems: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  lockedTitle: {
    fontFamily: 'CormorantGaramond_700Bold',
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
    backgroundColor: Colors.gold,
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
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 28,
    color: Colors.gold,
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
  archDistItem: {
    marginBottom: 12,
  },
  archDistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  archDistName: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: Colors.white,
  },
  archDistPercent: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: Colors.gold,
  },
  archDistBar: {
    height: 3,
    backgroundColor: Colors.lightGray,
    borderRadius: 1,
  },
  archDistFill: {
    height: 3,
    backgroundColor: Colors.gold,
    borderRadius: 1,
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
    fontFamily: 'CormorantGaramond_700Bold',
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
