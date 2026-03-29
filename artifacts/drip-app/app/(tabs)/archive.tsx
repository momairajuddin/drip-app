import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Image,
  Dimensions,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListScans,
  useGetMe,
  useDeleteScan,
  getListScansQueryKey,
  getGetMeQueryKey,
} from '@workspace/api-client-react';
import type { ScanSummary, UserProfile } from '@workspace/api-client-react';
import { Colors, getTierColor } from '@/constants/colors';
import { getImageUrl } from '@/lib/api';

type SortMode = 'recent' | 'score';

const NUM_COLUMNS = 2;
const GRID_GAP = 3;
const SCREEN_PADDING = 3;

export default function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [sort, setSort] = useState<SortMode>('recent');
  const { data: scans, isLoading } = useListScans({ sort });
  const { data: user } = useGetMe();
  const { mutate: deleteScan } = useDeleteScan();

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;
  const screenWidth = Dimensions.get('window').width;
  const tileSize = (screenWidth - SCREEN_PADDING * 2 - GRID_GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

  const scanList = (Array.isArray(scans) ? scans : []) as ScanSummary[];
  const userData = user as UserProfile | undefined;

  const toggleSort = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSort((s) => (s === 'recent' ? 'score' : 'recent'));
  };

  const handleDeleteScan = useCallback((scanId: number) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    Alert.alert(
      'DELETE SCAN',
      'This will permanently remove this scan from your archive.',
      [
        { text: 'CANCEL', style: 'cancel' },
        {
          text: 'DELETE',
          style: 'destructive',
          onPress: () => {
            deleteScan(
              { id: scanId },
              {
                onSuccess: () => {
                  queryClient.invalidateQueries({ queryKey: getListScansQueryKey() });
                  queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
                },
              },
            );
          },
        },
      ],
    );
  }, [deleteScan, queryClient]);

  const totalFits = userData?.totalScans ?? scanList.length;
  const avgScore = userData?.avgScore ?? 0;
  const bestDrip = userData?.highestScore ?? 0;

  const renderItem = ({ item, index }: { item: ScanSummary; index: number }) => {
    const tierColor = getTierColor(item.overallScore);
    const imgUrl = item.imagePath ? getImageUrl(item.imagePath) : null;
    const isLeft = index % NUM_COLUMNS === 0;

    return (
      <TouchableOpacity
        style={[
          styles.gridTile,
          {
            width: tileSize,
            height: tileSize * 1.3,
            marginLeft: isLeft ? 0 : GRID_GAP,
            marginBottom: GRID_GAP,
          },
        ]}
        onPress={() => router.push({ pathname: '/result', params: { scanId: String(item.id) } })}
        onLongPress={() => handleDeleteScan(item.id)}
        delayLongPress={500}
        activeOpacity={0.8}
      >
        {imgUrl ? (
          <Image source={{ uri: imgUrl }} style={styles.tileImage} resizeMode="cover" />
        ) : (
          <View style={styles.tilePlaceholder}>
            <Feather name="image" size={24} color={Colors.textMuted} />
          </View>
        )}
        <View style={styles.tileOverlay}>
          <View style={[styles.tileScoreBadge, { borderColor: tierColor }]}>
            <Text style={[styles.tileScore, { color: tierColor }]}>{item.overallScore}</Text>
          </View>
          <Text style={styles.tileArchetype} numberOfLines={1}>{item.styleArchetype}</Text>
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
          <Text style={[styles.statValue, { color: Colors.white }]}>{bestDrip || '\u2014'}</Text>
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
          numColumns={NUM_COLUMNS}
          contentContainerStyle={styles.grid}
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
    marginBottom: 16,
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
    fontFamily: 'Syne_700Bold',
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
  grid: {
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 100,
  },
  gridTile: {
    overflow: 'hidden',
    backgroundColor: Colors.darkGray,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tilePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tileScoreBadge: {
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tileScore: {
    fontFamily: 'Syne_700Bold',
    fontSize: 14,
  },
  tileArchetype: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: Colors.white,
    letterSpacing: 1,
    flex: 1,
  },
});
