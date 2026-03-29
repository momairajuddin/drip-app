import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/colors';

const FREE_FEATURES = [
  '3 scans per day',
  'Basic score breakdown',
  'Style archetype',
  'Scan history',
];

const PRO_FEATURES = [
  'Unlimited scans',
  'Detailed analysis + tips',
  'Celebrity style match',
  'Upgrade recommendations',
  'Style DNA profile',
  'Share cards',
  'Priority AI analysis',
];

export default function PremiumScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopPadding }]}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={22} color={Colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>DRIP<Text style={styles.dot}>.</Text> PRO</Text>
        <Text style={styles.subtitle}>UNLOCK YOUR FULL STYLE POTENTIAL</Text>

        <View style={styles.comparison}>
          <View style={styles.planCol}>
            <Text style={styles.planTitle}>FREE</Text>
            {FREE_FEATURES.map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <Feather name="check" size={14} color={Colors.textMuted} />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.planCol, styles.proPlan]}>
            <Text style={[styles.planTitle, { color: Colors.gold }]}>PRO</Text>
            {PRO_FEATURES.map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <Feather name="check" size={14} color={Colors.gold} />
                <Text style={[styles.featureText, { color: Colors.white }]}>{f}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.pricingSection}>
          <Text style={styles.price}>$4.99</Text>
          <Text style={styles.priceUnit}>/ MONTH</Text>
        </View>

        <TouchableOpacity style={styles.ctaBtn} activeOpacity={0.8}>
          <Text style={styles.ctaText}>START FREE TRIAL</Text>
        </TouchableOpacity>

        <Text style={styles.trialNote}>7-day free trial, cancel anytime</Text>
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
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeBtn: {
    padding: 8,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 42,
    color: Colors.white,
    letterSpacing: 6,
  },
  dot: {
    color: Colors.gold,
  },
  subtitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 4,
    marginTop: 8,
    marginBottom: 36,
  },
  comparison: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 36,
  },
  planCol: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  proPlan: {
    borderColor: Colors.gold,
  },
  planTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    color: Colors.textSecondary,
    letterSpacing: 3,
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  featureText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.textMuted,
    flex: 1,
  },
  pricingSection: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 24,
  },
  price: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 48,
    color: Colors.gold,
  },
  priceUnit: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  ctaBtn: {
    backgroundColor: Colors.gold,
    paddingVertical: 16,
    paddingHorizontal: 48,
    width: '100%',
    alignItems: 'center',
  },
  ctaText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: Colors.black,
    letterSpacing: 4,
  },
  trialNote: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 12,
  },
});
