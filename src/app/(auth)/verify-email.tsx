import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { AuthField } from '@/components/AuthField';
import { Banner, Button, Card } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { colors, spacing } from '@/theme';

const RESEND_COOLDOWN_SECONDS = 60;

// Port of web/src/app/verify-email/page.tsx — reached right after
// registering. The code belongs to the signed-in account, so this needs a
// session.
export default function VerifyEmailScreen() {
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { user, setUser, isBootstrapping } = useAuth();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function handleSubmit() {
    setError(null);
    setNotice(null);
    if (code.trim().length < 4) {
      setError('Enter the code from your email.');
      return;
    }
    setSubmitting(true);
    try {
      await api.verifyEmail(code.trim());
      if (user) setUser({ ...user, emailVerified: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not verify your email. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      const res = await api.resendVerification();
      setNotice(res.message);
      setCode('');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not send a new code. Please try again.');
    } finally {
      setResending(false);
    }
  }

  if (isBootstrapping) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator color={colors.trustBlue} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.centre}>
        <Text style={styles.centreText}>Sign in to verify your email.</Text>
        <Button label="Sign in" onPress={() => router.replace('/(auth)/login')} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: spacing.lg + bottom }]} keyboardShouldPersistTaps="handled">
      <Card style={{ alignItems: 'center', gap: spacing.xs }}>
        <Logo height={36} />
      </Card>

      {user.emailVerified ? (
        <Card style={{ alignItems: 'center', gap: spacing.sm }}>
          <Text style={styles.tick}>✅</Text>
          <Text style={styles.heading}>Email verified</Text>
          <Text style={styles.subtitle}>Thanks for confirming your email address.</Text>
          <Button label="Go to dashboard" onPress={() => router.dismissTo('/(tabs)')} />
        </Card>
      ) : (
        <Card style={{ gap: spacing.md }}>
          <View style={{ gap: 6, alignItems: 'center' }}>
            <Text style={styles.heading}>Check your email</Text>
            <Text style={styles.subtitle}>
              We sent a 6-character code to <Text style={styles.email}>{user.email}</Text>. Enter it below.
              It expires in 10 minutes.
            </Text>
          </View>

          <AuthField
            label="Verification code"
            value={code}
            onChangeText={(v) => setCode(v.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="ABC123"
            maxLength={12}
            style={{ letterSpacing: 4, textAlign: 'center', fontSize: 18, fontWeight: '700' }}
          />

          {error ? <Banner tone="info" message={error} /> : null}
          {notice ? <Banner tone="info" message={notice} /> : null}

          <Button label="Verify email" onPress={handleSubmit} loading={submitting} />

          <Pressable
            onPress={handleResend}
            disabled={resending || cooldown > 0}
            accessibilityRole="button"
            style={{ paddingVertical: 6 }}
          >
            <Text style={[styles.link, (resending || cooldown > 0) && styles.linkDisabled]}>
              {cooldown > 0 ? `Resend code in ${cooldown}s` : resending ? 'Sending…' : 'Resend code'}
            </Text>
          </Pressable>

          <Pressable onPress={() => router.dismissTo('/(tabs)')} accessibilityRole="button" style={{ paddingVertical: 2 }}>
            <Text style={styles.skip}>Skip for now</Text>
          </Pressable>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.md, flexGrow: 1, justifyContent: 'center' },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl, backgroundColor: colors.surface },
  centreText: { fontSize: 15, color: colors.textMuted },
  tick: { fontSize: 34 },
  heading: { fontSize: 19, fontWeight: '700', color: colors.trustBlue, textAlign: 'center' },
  subtitle: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  email: { fontWeight: '700', color: colors.text },
  link: { fontSize: 14, fontWeight: '600', color: colors.emeraldDark, textAlign: 'center' },
  linkDisabled: { color: colors.textMuted },
  skip: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
});
