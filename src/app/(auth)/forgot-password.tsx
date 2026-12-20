import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { AuthField } from '@/components/AuthField';
import { Banner, Button } from '@/components/ui';
import { colors, spacing } from '@/theme';

// Asks the API to email a reset link. The new password is set on the website.
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!email.trim()) return setError('Enter your email address.');
    setError(null);
    setSubmitting(true);
    try {
      await api.forgotPassword(email.trim().toLowerCase());
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + bottom }]} keyboardShouldPersistTaps="handled">
        {sent ? (
          <>
            <Text style={styles.title}>Check your email</Text>
            <Text style={styles.body}>
              If an account exists for {email.trim()}, we’ve sent a link to reset your password. It expires in 1 hour.
              Open it, choose a new password, then sign in here.
            </Text>
            <Button label="Back to sign in" onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Text style={styles.title}>Forgot your password?</Text>
            <Text style={styles.body}>Enter your email and we’ll send you a reset link.</Text>
            <AuthField
              label="Email Address"
              icon="✉️"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="agent@agency.com"
              onSubmitEditing={handleSubmit}
            />
            {error ? <Banner tone="info" message={error} /> : null}
            <Button label="Send reset link" onPress={handleSubmit} loading={submitting} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.xl, gap: spacing.lg },
  title: { fontSize: 21, fontWeight: '700', color: colors.trustBlue },
  body: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
});
