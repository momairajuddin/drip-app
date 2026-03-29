import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useListScans } from '@workspace/api-client-react';
import type { ScanSummary } from '@workspace/api-client-react';
import { Colors, getTierColor } from '@/constants/colors';
import { useDemo } from '@/context/DemoContext';
import { getImageUrl } from '@/lib/api';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { handleLogoTap, isDemo } = useDemo();
  const { data: recentScans } = useListScans({ sort: 'recent' });

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      base64: false,
    });

    if (!result.canceled && result.assets[0]) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      router.push({
        pathname: '/analyzing',
        params: { imageUri: result.assets[0].uri },
      });
    }
  };

  const openCamera = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    router.push('/camera');
  };

  const recentItems = (Array.isArray(recentScans) ? recentScans.slice(0, 4) : []) as ScanSummary[];

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity onPress={handleLogoTap} activeOpacity={0.9}>
          <Text style={styles.logo}>DRIP<Text style={styles.dot}>.</Text></Text>
        </TouchableOpacity>
        {isDemo && <Text style={styles.demoBadge}>DEMO</Text>}
        <TouchableOpacity
          onPress={() => router.push('/settings')}
          style={styles.settingsBtn}
        >
          <Feather name="settings" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.viewfinder}>
        <LinearGradient
          colors={['rgba(0,0,0,0.6)', 'transparent', 'transparent', 'rgba(0,0,0,0.6)']}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.crosshairV} />
        <View style={styles.crosshairH} />
        <View style={styles.cornerTL} />
        <View style={styles.cornerTR} />
        <View style={styles.cornerBL} />
        <View style={styles.cornerBR} />
        <Feather name="camera" size={40} color={Colors.textMuted} style={styles.cameraIcon} />
        <Text style={styles.viewfinderHint}>STRIKE A POSE</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.rateBtn} onPress={openCamera} activeOpacity={0.8}>
          <Text style={styles.rateBtnText}>RATE MY FIT</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={pickImage} activeOpacity={0.7}>
          <Text style={styles.uploadText}>UPLOAD FROM GALLERY</Text>
        </TouchableOpacity>
      </View>

      {recentItems.length > 0 && (
        <View style={styles.recentSection}>
          <Text style={styles.recentLabel}>RECENT</Text>
          <View style={styles.recentRow}>
            {recentItems.map((scan) => {
              const imgUrl = scan.imagePath ? getImageUrl(scan.imagePath) : null;
              return (
                <TouchableOpacity
                  key={scan.id}
                  style={styles.recentThumb}
                  onPress={() => router.push({ pathname: '/result', params: { scanId: String(scan.id) } })}
                >
                  {imgUrl ? (
                    <Image source={{ uri: imgUrl }} style={styles.recentThumbImage} resizeMode="cover" />
                  ) : (
                    <View style={styles.recentThumbInner}>
                      <Feather name="image" size={16} color={Colors.textMuted} />
                    </View>
                  )}
                  <View style={[styles.recentScoreBadge, { backgroundColor: getTierColor(scan.overallScore) }]}>
                    <Text style={styles.recentScoreText}>{scan.overallScore}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const CORNER_SIZE = 20;
const CORNER_BORDER = 2;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  logo: {
    fontFamily: 'Syne_700Bold',
    fontSize: 28,
    color: Colors.white,
    letterSpacing: 4,
  },
  dot: {
    color: Colors.white,
  },
  demoBadge: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 9,
    color: Colors.accentSoft,
    letterSpacing: 2,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: Colors.accentSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  settingsBtn: {
    marginLeft: 'auto',
    padding: 8,
  },
  viewfinder: {
    flex: 1,
    marginHorizontal: 20,
    backgroundColor: Colors.darkGray,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    maxHeight: '55%',
  },
  crosshairV: {
    position: 'absolute',
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  crosshairH: {
    position: 'absolute',
    width: 40,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  cameraIcon: {
    position: 'absolute',
  },
  viewfinderHint: {
    position: 'absolute',
    bottom: 20,
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: 'rgba(255,255,255,0.3)',
    letterSpacing: 4,
  },
  cornerTL: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderTopWidth: CORNER_BORDER,
    borderLeftWidth: CORNER_BORDER,
    borderColor: Colors.white,
  },
  cornerTR: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderTopWidth: CORNER_BORDER,
    borderRightWidth: CORNER_BORDER,
    borderColor: Colors.white,
  },
  cornerBL: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderBottomWidth: CORNER_BORDER,
    borderLeftWidth: CORNER_BORDER,
    borderColor: Colors.white,
  },
  cornerBR: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderBottomWidth: CORNER_BORDER,
    borderRightWidth: CORNER_BORDER,
    borderColor: Colors.white,
  },
  actions: {
    paddingHorizontal: 20,
    paddingTop: 24,
    alignItems: 'center',
    gap: 16,
  },
  rateBtn: {
    backgroundColor: Colors.white,
    paddingVertical: 16,
    paddingHorizontal: 48,
    width: '100%',
    alignItems: 'center',
  },
  rateBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 15,
    color: Colors.black,
    letterSpacing: 4,
  },
  uploadText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 3,
  },
  recentSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
  },
  recentLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 10,
  },
  recentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  recentThumb: {
    width: 64,
    height: 64,
    position: 'relative',
    overflow: 'hidden',
  },
  recentThumbImage: {
    width: '100%',
    height: '100%',
  },
  recentThumbInner: {
    flex: 1,
    backgroundColor: Colors.mediumGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentScoreBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  recentScoreText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 9,
    color: Colors.black,
  },
});
