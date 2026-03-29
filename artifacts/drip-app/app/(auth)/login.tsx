import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRegister, useLogin } from '@workspace/api-client-react';
import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/typography';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login: saveToken } = useAuth();

  const registerMutation = useRegister();
  const loginMutation = useLogin();

  const isLoading = registerMutation.isPending || loginMutation.isPending;

  const handleSubmit = async () => {
    setError('');
    if (!email || !password || (isSignUp && !username)) {
      setError('Please fill in all fields');
      return;
    }

    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      if (isSignUp) {
        const data = await registerMutation.mutateAsync({
          data: { email, username, password },
        });
        await saveToken((data as { token: string }).token);
      } else {
        const data = await loginMutation.mutateAsync({
          data: { email, password },
        });
        await saveToken((data as { token: string }).token);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      setError(message);
    }
  };

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 60 + webTopPadding }]}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <Text style={styles.logo}>DRIP<Text style={styles.dot}>.</Text></Text>
        <Text style={styles.subtitle}>RATE YOUR FIT</Text>
      </View>

      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[styles.toggleBtn, !isSignUp && styles.toggleActive]}
          onPress={() => setIsSignUp(false)}
        >
          <Text style={[styles.toggleText, !isSignUp && styles.toggleTextActive]}>
            SIGN IN
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, isSignUp && styles.toggleActive]}
          onPress={() => setIsSignUp(true)}
        >
          <Text style={[styles.toggleText, isSignUp && styles.toggleTextActive]}>
            CREATE ACCOUNT
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="EMAIL"
          placeholderTextColor={Colors.textMuted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        {isSignUp && (
          <TextInput
            style={styles.input}
            placeholder="USERNAME"
            placeholderTextColor={Colors.textMuted}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
        )}
        <TextInput
          style={styles.input}
          placeholder="PASSWORD"
          placeholderTextColor={Colors.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={isLoading}
          activeOpacity={0.7}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.black} />
          ) : (
            <Text style={styles.submitText}>ENTER</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
    paddingHorizontal: 32,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    fontFamily: 'CormorantGaramond_700Bold',
    fontSize: 48,
    color: Colors.white,
    letterSpacing: 6,
  },
  dot: {
    color: Colors.gold,
  },
  subtitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: Colors.textSecondary,
    letterSpacing: 6,
    marginTop: 4,
  },
  toggleContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 32,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: Colors.white,
  },
  toggleText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  toggleTextActive: {
    color: Colors.black,
  },
  form: {
    gap: 16,
  },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: 14,
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: Colors.white,
    letterSpacing: 2,
  },
  error: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    color: Colors.error,
  },
  submitBtn: {
    backgroundColor: Colors.white,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
    color: Colors.black,
    letterSpacing: 4,
  },
});
