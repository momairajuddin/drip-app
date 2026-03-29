import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRegister, useLogin, useSocialLogin } from '@workspace/api-client-react';
import type { AuthResponse } from '@workspace/api-client-react';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '';

const googleDiscovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
};

function AppleLogo({ size = 18 }: { size?: number }) {
  return (
    <Text style={{ fontSize: size, color: '#FFFFFF', marginRight: 8 }}>&#xF8FF;</Text>
  );
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [socialLoading, setSocialLoading] = useState<'google' | 'apple' | null>(null);
  const { login: saveToken } = useAuth();

  const registerMutation = useRegister();
  const loginMutation = useLogin();
  const socialLoginMutation = useSocialLogin();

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

      let response: AuthResponse;
      if (isSignUp) {
        response = await registerMutation.mutateAsync({
          data: { email, username, password },
        }) as AuthResponse;
      } else {
        response = await loginMutation.mutateAsync({
          data: { email, password },
        }) as AuthResponse;
      }
      await saveToken(response.token);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      setError(message);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSocialLoading('google');

    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      const redirectUri = AuthSession.makeRedirectUri({ scheme: 'drip-app' });
      const nonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        Math.random().toString(36)
      );

      const authRequest = new AuthSession.AuthRequest({
        clientId: GOOGLE_CLIENT_ID,
        redirectUri,
        scopes: ['openid', 'profile', 'email'],
        responseType: AuthSession.ResponseType.IdToken,
        extraParams: { nonce },
      });

      const result = await authRequest.promptAsync(googleDiscovery);

      if (result.type === 'cancel' || result.type === 'dismiss') {
        setSocialLoading(null);
        return;
      }

      if (result.type === 'success' && result.params?.id_token) {
        const response = await socialLoginMutation.mutateAsync({
          data: { provider: 'google' as const, idToken: result.params.id_token },
        }) as AuthResponse;
        await saveToken(response.token);
      } else {
        setError('Google sign-in failed. Please try again.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google sign-in failed';
      setError(message);
    } finally {
      setSocialLoading(null);
    }
  };

  const handleAppleSignIn = async () => {
    setError('');
    setSocialLoading('apple');

    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      if (Platform.OS === 'ios') {
        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
        });

        if (!credential.identityToken) {
          setError('Apple sign-in failed. No identity token received.');
          setSocialLoading(null);
          return;
        }

        const fullName = credential.fullName
          ? [credential.fullName.givenName, credential.fullName.familyName].filter(Boolean).join(' ')
          : undefined;

        const response = await socialLoginMutation.mutateAsync({
          data: {
            provider: 'apple' as const,
            idToken: credential.identityToken,
            fullName: fullName || undefined,
          },
        }) as AuthResponse;
        await saveToken(response.token);
      } else {
        setError('Apple Sign-In is only available on iOS devices');
      }
    } catch (err: unknown) {
      if ((err as { code?: string })?.code === 'ERR_REQUEST_CANCELED') {
        setSocialLoading(null);
        return;
      }
      const message = err instanceof Error ? err.message : 'Apple sign-in failed';
      setError(message);
    } finally {
      setSocialLoading(null);
    }
  };

  const webTopPadding = Platform.OS === 'web' ? 67 : 0;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top + 60 + webTopPadding }]}
      contentContainerStyle={styles.contentContainer}
      keyboardShouldPersistTaps="handled"
    >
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

      <View style={styles.dividerContainer}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR</Text>
        <View style={styles.dividerLine} />
      </View>

      <View style={styles.socialContainer}>
        <TouchableOpacity
          style={styles.googleBtn}
          onPress={handleGoogleSignIn}
          disabled={socialLoading !== null}
          activeOpacity={0.7}
        >
          {socialLoading === 'google' ? (
            <ActivityIndicator color={Colors.black} />
          ) : (
            <View style={styles.socialBtnContent}>
              <GoogleIcon />
              <Text style={styles.googleBtnText}>Continue with Google</Text>
            </View>
          )}
        </TouchableOpacity>

        {Platform.OS === 'ios' && (
          <TouchableOpacity
            style={styles.appleBtn}
            onPress={handleAppleSignIn}
            disabled={socialLoading !== null}
            activeOpacity={0.7}
          >
            {socialLoading === 'apple' ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <View style={styles.socialBtnContent}>
                <Text style={styles.appleLogo}>{'\uF8FF'}</Text>
                <Text style={styles.appleBtnText}>Continue with Apple</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

function GoogleIcon() {
  return (
    <View style={googleIconStyles.container}>
      <Text style={googleIconStyles.letter}>G</Text>
    </View>
  );
}

const googleIconStyles = StyleSheet.create({
  container: {
    width: 20,
    height: 20,
    borderRadius: 2,
    backgroundColor: '#4285F4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  letter: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
    paddingHorizontal: 32,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    fontFamily: 'Syne_700Bold',
    fontSize: 48,
    color: Colors.white,
    letterSpacing: 6,
  },
  dot: {
    color: Colors.white,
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
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 28,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    color: Colors.textSecondary,
    letterSpacing: 3,
    marginHorizontal: 16,
  },
  socialContainer: {
    gap: 12,
  },
  googleBtn: {
    backgroundColor: Colors.white,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    minHeight: 50,
  },
  appleBtn: {
    backgroundColor: Colors.black,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.white,
    minHeight: 50,
  },
  socialBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    color: Colors.black,
    letterSpacing: 0.5,
  },
  appleLogo: {
    fontSize: 18,
    color: Colors.white,
    marginRight: 10,
  },
  appleBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    color: Colors.white,
    letterSpacing: 0.5,
  },
});
