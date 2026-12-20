import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { AuthField, Checkbox, PasswordField } from '@/components/AuthField';
import { Banner, Button } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { colors, radius, spacing } from '@/theme';

// Port of web/src/app/login/page.tsx: the web uses a split screen (photo
// branding panel on the left, form card on the right). On a phone the panel
// becomes the hero band above the card, keeping the same lockup, heading,
// supporting copy and form content.
export default function LoginScreen() {
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { login, sessionExpired } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const { token, user } = await api.login({ email: email.trim().toLowerCase(), password, rememberMe });
      // Unticked: stay signed in only until the app is closed or reloaded.
      await login(token, user, rememberMe);
      router.dismissTo('/(tabs)');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: bottom }]} keyboardShouldPersistTaps="handled">
        {/* Branding panel */}
        <ImageBackground source={require('../../../assets/images/hero-towers-day.jpg')} style={styles.hero} resizeMode="cover">
          <View style={styles.heroOverlay} />
          <View style={styles.heroGlowGreen} />
          <View style={styles.heroGlowGold} />
          <View style={styles.heroContent}>
            <View style={styles.brandRow}>
              <Logo height={40} onDark />
            </View>
            <Text style={styles.heroHeading}>Welcome back to the future of real estate.</Text>
            <Text style={styles.heroBody}>
              Access AI-assisted listing tools, manage your properties, and reach buyers searching
              globally — all from your agent dashboard.
            </Text>
          </View>
        </ImageBackground>

        {/* Form card */}
        <View style={styles.cardWrap}>
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Sign In</Text>
              <Text style={styles.cardSubtitle}>Enter your credentials to access your dashboard.</Text>
            </View>

            <View style={styles.form}>
              <AuthField
                label="Email Address"
                icon="✉️"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                placeholder="agent@agency.com"
              />

              <PasswordField
                label="Password"
                value={password}
                onChangeText={setPassword}
                autoComplete="password"
                onSubmitEditing={handleSubmit}
                action={
                  // Ported from web, but password reset on mobile isn't built
                  // yet — it explains instead of pointing at a route that
                  // doesn't exist here.
                  <Pressable
                    onPress={() => setError('Password reset is available on the website for now — use "Forgot password?" there.')}
                    accessibilityRole="button"
                    hitSlop={8}
                  >
                    <Text style={styles.link}>Forgot password?</Text>
                  </Pressable>
                }
              />

              <Checkbox label="Remember me for 30 days" checked={rememberMe} onChange={setRememberMe} />

              {sessionExpired && !error ? <Banner tone="info" message="Your session ended. Please sign in again." /> : null}
              {error ? <Banner tone="info" message={error} /> : null}

              <Button label="Sign in" onPress={handleSubmit} loading={submitting} />

              <Pressable
                onPress={() => router.dismissTo('/(tabs)')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.homeButton, pressed && { opacity: 0.8 }]}
              >
                <Icon name="home" color={colors.emeraldDark} size={20} />
                <Text style={styles.homeText}>Go back home</Text>
              </Pressable>

              <Text style={styles.footer}>
                Don&apos;t have an account?{' '}
                <Link href="/(auth)/register" style={styles.footerLink}>
                  Sign up as Agent
                </Link>
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.surface },
  scroll: { flexGrow: 1 },
  hero: { minHeight: 280, justifyContent: 'center', overflow: 'hidden' },
  heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15,23,42,0.82)' },
  heroGlowGreen: {
    position: 'absolute',
    top: -80,
    right: -70,
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: 'rgba(16,185,129,0.10)',
  },
  heroGlowGold: {
    position: 'absolute',
    bottom: -90,
    left: -70,
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: 'rgba(212,175,55,0.06)',
  },
  heroContent: { paddingHorizontal: spacing.xl, paddingVertical: spacing.xl, gap: spacing.sm },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  heroHeading: { fontSize: 24, fontWeight: '800', color: colors.white, lineHeight: 31, letterSpacing: -0.4 },
  heroBody: { fontSize: 14, lineHeight: 21, color: '#bec6e0' },
  cardWrap: { flex: 1, backgroundColor: colors.surface, padding: spacing.lg, justifyContent: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  cardHead: { gap: 4 },
  cardTitle: { fontSize: 21, fontWeight: '700', color: colors.trustBlue },
  cardSubtitle: { fontSize: 14, color: colors.textMuted },
  form: { gap: spacing.lg },
  homeButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.emerald,
    backgroundColor: '#e8f9f1',
  },
  homeText: { fontSize: 15, fontWeight: '700', color: colors.emeraldDark },
  link: { fontSize: 13, fontWeight: '600', color: colors.emeraldDark },
  footer: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  footerLink: { fontSize: 14, fontWeight: '700', color: colors.emeraldDark },
});
