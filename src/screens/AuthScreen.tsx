import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { EditorialTextField } from '../components/FlatPoolComponents';
import {
  sendPasswordResetEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/auth';
import { Colors, Tokens, Typography } from '../theme/theme';
import { getErrorMessage } from '../utils/format';

const FLATPOOL_LOGO = require('../../assets/images/ic_flatpool_logo_1796247738915.jpg');

type AuthMode = 'SIGN_IN' | 'SIGN_UP';

export function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('SIGN_IN');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<
    'EMAIL' | 'GOOGLE' | 'RESET' | null
  >(null);

  const isSignUp = mode === 'SIGN_UP';
  const isBusy = loadingAction !== null;

  const handleToggleMode = () => {
    setMode((prev) => (prev === 'SIGN_IN' ? 'SIGN_UP' : 'SIGN_IN'));
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleEmailAuth = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    if (isSignUp && cleanName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoadingAction('EMAIL');
    try {
      if (isSignUp) {
        const data = await signUpWithEmail(cleanName, cleanEmail, password);
        if (data.user && !data.session) {
          setInfoMsg('Check your email to confirm your account, then sign in.');
          setMode('SIGN_IN');
        }
      } else {
        await signInWithEmail(cleanEmail, password);
      }
    } catch (err) {
      console.error('[AuthScreen] Email auth failed:', err);
      setErrorMsg(getErrorMessage(err, 'Authentication failed.'));
    } finally {
      setLoadingAction(null);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoadingAction('GOOGLE');
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('[AuthScreen] Google auth failed:', err);
      setErrorMsg(getErrorMessage(err, 'Google sign-in failed.'));
    } finally {
      setLoadingAction(null);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Enter your email above to receive a password reset link.');
      return;
    }

    setLoadingAction('RESET');
    try {
      await sendPasswordResetEmail(cleanEmail);
      setInfoMsg(`Password reset link sent to ${cleanEmail}.`);
    } catch (err) {
      console.error('[AuthScreen] Password reset failed:', err);
      setErrorMsg(getErrorMessage(err, 'Could not send password reset email.'));
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            {/* 1. Logo + Title + 4-word Subtitle */}
            <View style={styles.header}>
              <View style={styles.logoFrame}>
                <Image
                  source={FLATPOOL_LOGO}
                  style={styles.logoImage}
                  resizeMode="cover"
                />
              </View>
              <Text style={[Typography.displaySmall, { marginTop: 14 }]}>
                FlatPool
              </Text>
              <Text style={[Typography.bodyLarge, styles.subtitle]}>
                Simple shared flat expenses
              </Text>
            </View>

            {/* 2. Continue with Google Pill Button */}
            <Pressable
              onPress={handleGoogleAuth}
              disabled={isBusy}
              style={({ pressed }) => [
                styles.googleButton,
                pressed && !isBusy && { opacity: 0.75 },
                isBusy && { opacity: 0.7 },
              ]}
            >
              {loadingAction === 'GOOGLE' ? (
                <ActivityIndicator size="small" color={Colors.deepEspresso} />
              ) : (
                <>
                  <GoogleIcon />
                  <Text style={styles.googleButtonText}>
                    Continue with Google
                  </Text>
                </>
              )}
            </Pressable>

            {/* 3. Subtle "or" Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={[Typography.bodySmall, styles.dividerText]}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* 4. Minimal Inputs */}
            <View style={styles.form}>
              {isSignUp && (
                <EditorialTextField
                  value={fullName}
                  onChangeText={setFullName}
                  label="Full Name"
                  placeholder="Your name"
                  autoCapitalize="words"
                  editable={!isBusy}
                />
              )}

              <EditorialTextField
                value={email}
                onChangeText={setEmail}
                label="Email"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isBusy}
              />

              <EditorialTextField
                value={password}
                onChangeText={setPassword}
                label="Password"
                placeholder="Min. 6 characters"
                autoCapitalize="none"
                secureTextEntry
                editable={!isBusy}
              />

              {!isSignUp && (
                <Pressable
                  onPress={() => void handleForgotPassword()}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.forgotRow,
                    pressed && !isBusy && { opacity: 0.75 },
                  ]}
                >
                  {loadingAction === 'RESET' ? (
                    <ActivityIndicator
                      size="small"
                      color={Colors.warmTerracotta}
                    />
                  ) : (
                    <Text style={styles.forgotText}>Forgot Password?</Text>
                  )}
                </Pressable>
              )}

              {errorMsg && (
                <Text style={[Typography.bodySmall, styles.errorText]}>
                  {errorMsg}
                </Text>
              )}

              {infoMsg && (
                <Text style={[Typography.bodySmall, styles.infoText]}>
                  {infoMsg}
                </Text>
              )}

              {/* 5. Primary Terracotta Pill Button */}
              <Pressable
                onPress={handleEmailAuth}
                disabled={isBusy}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && !isBusy && { opacity: 0.75 },
                  isBusy && { opacity: 0.75 },
                ]}
              >
                {loadingAction === 'EMAIL' ? (
                  <ActivityIndicator size="small" color={Colors.creamWhite} />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    {isSignUp ? 'Create Account' : 'Sign In'}
                  </Text>
                )}
              </Pressable>
            </View>

            {/* 6. Simple Bottom Toggle Link */}
            <Pressable
              onPress={handleToggleMode}
              disabled={isBusy}
              style={({ pressed }) => [
                styles.toggleLink,
                pressed && !isBusy && { opacity: 0.75 },
              ]}
            >
              <Text style={[Typography.bodyMedium, styles.toggleText]}>
                {isSignUp
                  ? 'Already have an account? '
                  : "Don't have an account? "}
                <Text style={styles.toggleHighlight}>
                  {isSignUp ? 'Sign In' : 'Sign Up'}
                </Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function GoogleIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.22 7.2 24 12 24Z"
      />
      <Path
        fill="#FBBC05"
        d="M5.02 14.03A7.2 7.2 0 0 1 4.64 12c0-.71.13-1.39.38-2.03V6.83H1.01A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.01 5.17l4.01-3.14Z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.2 0 3.05 2.78 1.01 6.83l4.01 3.14C6 6.94 8.75 4.75 12 4.75Z"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paperCream,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Tokens.spaceXxl,
    paddingVertical: Tokens.spaceXxl,
  },
  container: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoFrame: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    overflow: 'hidden',
    backgroundColor: Colors.lightPeachCream,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  subtitle: {
    color: Colors.espressoMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  googleButton: {
    height: 52,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.creamWhite,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: Colors.deepEspresso,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  googleButtonText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(74, 53, 37, 0.22)',
  },
  dividerText: {
    color: Colors.espressoMuted,
  },
  form: {
    gap: 14,
  },
  forgotRow: {
    alignSelf: 'flex-end',
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  forgotText: {
    ...Typography.labelMedium,
    fontWeight: '700',
    color: Colors.warmTerracotta,
  },
  errorText: {
    color: Colors.rustAccent,
    marginLeft: 4,
    fontWeight: '600',
  },
  infoText: {
    color: Colors.deepEspresso,
    marginLeft: 4,
    fontWeight: '600',
  },
  primaryButton: {
    height: 52,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.warmTerracotta,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: Colors.deepEspresso,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryButtonText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.creamWhite,
  },
  toggleLink: {
    marginTop: 24,
    alignItems: 'center',
    paddingVertical: 8,
  },
  toggleText: {
    color: Colors.espressoMuted,
  },
  toggleHighlight: {
    color: Colors.deepEspresso,
    fontWeight: '700',
  },
});
