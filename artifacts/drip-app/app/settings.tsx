import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import { useGetMe } from '@workspace/api-client-react';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { logout } = useAuth();
  const { data: user } = useGetMe();

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  const userData = user as {
    username?: string;
    email?: string;
    isPremium?: boolean;
    totalScans?: number;
  } | undefined;

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>SETTINGS</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Feather name="user" size={28} color={Colors.textMuted} />
          </View>
          <Text style={styles.username}>{userData?.username ?? 'User'}</Text>
          <Text style={styles.email}>{userData?.email ?? ''}</Text>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/premium')}
          >
            <Feather name="zap" size={18} color={Colors.gold} />
            <Text style={styles.menuText}>DRIP PRO</Text>
            <Feather name="chevron-right" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.menuItem}>
            <Feather name="bar-chart-2" size={18} color={Colors.textSecondary} />
            <Text style={styles.menuText}>TOTAL SCANS: {userData?.totalScans ?? 0}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.menuItem}>
            <Feather name="info" size={18} color={Colors.textSecondary} />
            <Text style={styles.menuText}>ABOUT DRIP.</Text>
          </View>
          <View style={styles.menuItem}>
            <Feather name="shield" size={18} color={Colors.textSecondary} />
            <Text style={styles.menuText}>PRIVACY POLICY</Text>
          </View>
        </View>

        <View style={styles.section}>
          <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
            <Feather name="log-out" size={18} color={Colors.error} />
            <Text style={[styles.menuText, { color: Colors.error }]}>SIGN OUT</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>DRIP. v1.0.0</Text>
      </ScrollView>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    padding: 8,
  },
  headerTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 4,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 28,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    marginBottom: 24,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.darkGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  username: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 24,
    color: Colors.white,
  },
  email: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  menuText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: Colors.white,
    letterSpacing: 2,
    flex: 1,
  },
  version: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 10,
    color: Colors.textMuted,
    textAlign: 'center',
    letterSpacing: 2,
    marginTop: 20,
  },
});
