import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useListScans, useGetMe } from '@workspace/api-client-react';
import type { ScanSummary, UserProfile } from '@workspace/api-client-react';
import { Colors, getTierColor } from '@/constants/colors';
import { getImageUrl } from '@/lib/api';

type SortMode = 'recent' | 'score';

export default function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [sort, setSort] = useState<SortMode>('recent');
  const { data: scans, isLoading } = useListScans({ sort });
  const { data: user } = useGetMe();

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  const scanList = (Array.isArray(scans) ? scans : []) as ScanSummary[];
  const userData = user as UserProfile | undefined;

  const toggleSort = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSort((s) => (s === 'recent' ? 'score' : 'recent'));
  };

  const totalFits = userData?.totalScans ?? scanList.length;
  const avgScore = userData?.avgScore ?? 0;
  const bestDrip = userData?.highestScore ?? 0;

  const renderItem = ({ item }: { item: ScanSummary }) => {
    const tierColor = getTierColor(item.overallScore);
    const date = new Date(item.createdAt);
    const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
    const imgUrl = item.imagePath ? getImageUrl(item.imagePath) : null;

    return (
      <TouchableOpacity
        style={styles.scanCard}
        onPress={() => router.push({ pathname: '/result', params: { scanId: String(item.id) } })}
        activeOpacity={0.7}
      >
        <View style={styles.scanThumb}>
          {imgUrl ? (
            <Image source={{ uri: imgUrl }} style={styles.scanThumbImage} resizeMode="cover" />
          ) : (
            <Feather name="image" size={18} color={Colors.textMuted} />
          )}
        </View>
        <View style={styles.scanInfo}>
          <Text style={styles.scanArchetype}>{item.styleArchetype}</Text>
          <Text style={styles.scanDate}>{dateStr}</Text>
        </View>
        <View style={[styles.scoreBadge, { borderColor: tierColor }]}>
          <Text style={[styles.scoreBadgeText, { color: tierColor }]}>{item.overallScore}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
      <View style={styles.header}>
        <Text style={styles.title}>ARCHIVE</Text>
        <TouchableOpacity onPress={toggleSort} style={styles.sortBtn}>
          <Text style={styles.sortText}>{sort === 'recent' ? 'RECENT' : 'TOP RATED'}</Text>
          <Feather name="chevron-down" size={14} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.stats}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalFits}</Text>
          <Text style={styles.statLabel}>TOTAL FITS</Text>
        </View>
        <View style={[styles.statItem, styles.statBorder]}>
          <Text style={styles.statValue}>{avgScore || '\u2014'}</Text>
          <Text style={styles.statLabel}>AVG SCORE</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: Colors.gold }]}>{bestDrip || '\u2014'}</Text>
          <Text style={styles.statLabel}>BEST DRIP</Text>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator color={Colors.white} style={styles.loader} />
      ) : scanList.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="camera-off" size={40} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>NO DRIP YET</Text>
          <TouchableOpacity
            style={styles.emptyCta}
            onPress={() => router.push('/(tabs)')}
          >
            <Text style={styles.emptyCtaText}>SCAN YOUR FIRST FIT</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={scanList}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          scrollEnabled={scanList.length > 0}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
    color: Colors.white,
    letterSpacing: 4,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  stats: {
    flexDirection: 'row',
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
  },
  statBorder: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.border,
  },
  statValue: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 24,
    color: Colors.white,
  },
  statLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 9,
    color: Colors.textMuted,
    letterSpacing: 2,
    marginTop: 4,
  },
  loader: {
    marginTop: 40,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  emptyTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: Colors.textSecondary,
    letterSpacing: 4,
  },
  emptyCta: {
    borderWidth: 1,
    borderColor: Colors.white,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 8,
  },
  emptyCtaText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.white,
    letterSpacing: 3,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  scanThumb: {
    width: 48,
    height: 48,
    backgroundColor: Colors.darkGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    overflow: 'hidden',
  },
  scanThumbImage: {
    width: 48,
    height: 48,
  },
  scanInfo: {
    flex: 1,
  },
  scanArchetype: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
    color: Colors.white,
    letterSpacing: 1,
  },
  scanDate: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  scoreBadge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  scoreBadgeText: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 16,
  },
});
