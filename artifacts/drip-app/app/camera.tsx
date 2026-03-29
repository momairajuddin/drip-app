import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/colors';

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [photo, setPhoto] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top + webTopPadding }]}>
        <StatusBar style="light" />
        <Feather name="camera-off" size={40} color={Colors.textMuted} />
        <Text style={styles.permText}>CAMERA ACCESS REQUIRED</Text>
        <Text style={styles.permDesc}>Allow camera access to rate your fit</Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>GRANT ACCESS</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
          <Text style={styles.backLinkText}>GO BACK</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    const result = await cameraRef.current.takePictureAsync({ quality: 0.8 });
    if (result) {
      setPhoto(result.uri);
    }
  };

  const toggleFacing = () => {
    setFacing((f) => (f === 'front' ? 'back' : 'front'));
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const analyze = () => {
    if (photo) {
      router.replace({ pathname: '/analyzing', params: { imageUri: photo } });
    }
  };

  const retake = () => {
    setPhoto(null);
  };

  if (photo) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
        <StatusBar style="light" />
        <Image source={{ uri: photo }} style={styles.preview} resizeMode="cover" />
        <View style={[styles.previewActions, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 20 }]}>
          <TouchableOpacity style={styles.retakeBtn} onPress={retake} activeOpacity={0.7}>
            <Feather name="refresh-cw" size={18} color={Colors.white} />
            <Text style={styles.retakeBtnText}>RETAKE</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.analyzeBtn} onPress={analyze} activeOpacity={0.7}>
            <Text style={styles.analyzeBtnText}>ANALYZE</Text>
            <Feather name="arrow-right" size={18} color={Colors.black} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
      <StatusBar style="light" />

      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>CAPTURE YOUR FIT</Text>
        <TouchableOpacity onPress={toggleFacing} style={styles.flipBtn}>
          <Feather name="refresh-cw" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
        />
        <View style={styles.cornerTL} />
        <View style={styles.cornerTR} />
        <View style={styles.cornerBL} />
        <View style={styles.cornerBR} />
      </View>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 20 }]}>
        <View style={{ width: 50 }} />
        <TouchableOpacity style={styles.captureBtn} onPress={takePhoto} activeOpacity={0.7}>
          <View style={styles.captureInner} />
        </TouchableOpacity>
        <View style={{ width: 50 }} />
      </View>
    </View>
  );
}

const CORNER_SIZE = 24;
const CORNER_BORDER = 2;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 40,
  },
  permText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: Colors.white,
    letterSpacing: 3,
    marginTop: 16,
  },
  permDesc: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  permBtn: {
    backgroundColor: Colors.white,
    paddingVertical: 14,
    paddingHorizontal: 32,
    marginTop: 8,
  },
  permBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: Colors.black,
    letterSpacing: 3,
  },
  backLink: {
    padding: 12,
  },
  backLinkText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeBtn: {
    padding: 8,
  },
  topTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 4,
  },
  flipBtn: {
    padding: 8,
  },
  cameraContainer: {
    flex: 1,
    marginHorizontal: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  camera: {
    flex: 1,
  },
  preview: {
    flex: 1,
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
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 20,
    gap: 40,
  },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.white,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  retakeBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.white,
    paddingVertical: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  retakeBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
    color: Colors.white,
    letterSpacing: 3,
  },
  analyzeBtn: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingVertical: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  analyzeBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
    color: Colors.black,
    letterSpacing: 3,
  },
});
