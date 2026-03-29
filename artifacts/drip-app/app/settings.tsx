import React, { useState } from 'react';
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
import type { UserProfile } from '@workspace/api-client-react';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { useDemo } from '@/context/DemoContext';
import { deleteAccount } from '@/lib/api';

const STYLE_TAGS = ['Minimal', 'Streetwear', 'Classic', 'Avant-Garde', 'Casual', 'Formal', 'Vintage', 'Sporty'];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { logout } = useAuth();
  const { isDemo } = useDemo();
  const { data: user } = useGetMe();
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;
  const userData = user as UserProfile | undefined;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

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

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This action is permanent and will delete all your data, scan history, and Style DNA profile. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
              await logout();
              router.replace('/');
            } catch {
              Alert.alert('Error', 'Failed to delete account. Please try again.');
            }
          },
        },
      ]
    );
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
          {isDemo && <Text style={styles.demoBadge}>DEMO MODE</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>STYLE PREFERENCES</Text>
          <View style={styles.tagsGrid}>
            {STYLE_TAGS.map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagChip, isSelected && styles.tagChipActive]}
                  onPress={() => toggleTag(tag)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.tagChipText, isSelected && styles.tagChipTextActive]}>
                    {tag.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.menuSection}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/premium')}
          >
            <Feather name="zap" size={18} color={Colors.white} />
            <Text style={styles.menuText}>DRIP PRO</Text>
            {(user as { isPremium?: boolean } | undefined)?.isPremium ? (
              <View style={{ backgroundColor: Colors.white, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 10, color: Colors.black, letterSpacing: 2 }}>ACTIVE</Text>
              </View>
            ) : (
              <Feather name="chevron-right" size={18} color={Colors.textMuted} />
            )}
          </TouchableOpacity>

          <View style={styles.menuItem}>
            <Feather name="bar-chart-2" size={18} color={Colors.textSecondary} />
            <Text style={styles.menuText}>TOTAL SCANS: {userData?.totalScans ?? 0}</Text>
          </View>
        </View>

        <View style={styles.menuSection}>
          <View style={styles.menuItem}>
            <Feather name="info" size={18} color={Colors.textSecondary} />
            <Text style={styles.menuText}>ABOUT DRIP.</Text>
          </View>
          <View style={styles.menuItem}>
            <Feather name="shield" size={18} color={Colors.textSecondary} />
            <Text style={styles.menuText}>PRIVACY POLICY</Text>
          </View>
        </View>

        <View style={styles.menuSection}>
          <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
            <Feather name="log-out" size={18} color={Colors.error} />
            <Text style={[styles.menuText, { color: Colors.error }]}>SIGN OUT</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={handleDeleteAccount}>
            <Feather name="trash-2" size={18} color={Colors.error} />
            <Text style={[styles.menuText, { color: Colors.error }]}>DELETE ACCOUNT</Text>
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
    fontFamily: 'Syne_700Bold',
    fontSize: 24,
    color: Colors.white,
  },
  email: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  demoBadge: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 9,
    color: Colors.accentSoft,
    letterSpacing: 2,
    marginTop: 8,
    borderWidth: 1,
    borderColor: Colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 12,
  },
  tagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tagChipActive: {
    borderColor: Colors.white,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  tagChipText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  tagChipTextActive: {
    color: Colors.white,
  },
  menuSection: {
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
