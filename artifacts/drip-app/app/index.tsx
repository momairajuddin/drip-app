import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

export default function SplashScreen() {
  const { token, isLoading } = useAuth();
  const router = useRouter();

  const opacity = useSharedValue(0);
  const dotOpacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) });
    dotOpacity.value = withDelay(400, withTiming(1, { duration: 600 }));
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(() => {
      if (token) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)/login');
      }
    }, 1800);
    return () => clearTimeout(timer);
  }, [isLoading, token]);

  const textAnim = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const dotAnim = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
  }));

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Animated.View style={[styles.logoContainer, textAnim]}>
        <Text style={styles.logo}>DRIP</Text>
        <Animated.Text style={[styles.dot, dotAnim]}>.</Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  logo: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 64,
    color: Colors.white,
    letterSpacing: 8,
  },
  dot: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 64,
    color: Colors.gold,
  },
});
