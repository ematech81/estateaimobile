import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { AuthField } from '@/components/AuthField';
import { Banner, Button, Card } from '@/components/ui';
import { Skeleton } from '@/components/MetricCard';
import { colors, radius, spacing } from '@/theme';

// Port of web/src/app/agent/profile/page.tsx — email is read-only (it's the
// account identity), the rest are editable.
export default function ProfileScreen() {
  const { bottom } = useSafeAreaInsets();
  const { user, setUser, isBootstrapping } = useAuth();
  const toast = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [primaryLocation, setPrimaryLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (isBootstrapping) return;
    (async () => {
      try {
        const res = await api.getMe();
        setName(res.user.name);
        setPhone(res.user.phone ?? '');
        setBusinessName(res.user.businessName ?? '');
        setPrimaryLocation(res.user.primaryLocation ?? '');
        setUser(res.user);
      } catch {
        setError('Could not load your profile. Please try logging in again.');
      } finally {
        setLoaded(true);
      }
    })();
  }, [isBootstrapping, setUser]);

  async function handleSave() {
    setError(null);
    if (name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.updateProfile({
        name: name.trim(),
        phone: phone.trim() || undefined,
        businessName: businessName.trim() || undefined,
        primaryLocation: primaryLocation.trim() || undefined,
      });
      // Keep AuthContext's copy in sync so the dashboard greeting and the
      // account badge update without a re-fetch.
      setUser(res.user);
      toast.show('Profile updated', 'success');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not save your profile.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!loaded) {
    return (
      <View style={styles.loading}>
        <Skeleton height={90} />
        <Skeleton height={48} />
        <Skeleton height={48} />
        <Skeleton height={48} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottom }]} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: spacing.xs }}>
          <View style={styles.emailRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.emailLabel}>Email</Text>
              <Text style={styles.emailValue}>{user?.email}</Text>
            </View>
            <View style={[styles.statusPill, user?.verificationStatus === 'verified' ? styles.statusGood : styles.statusPending]}>
              <Text style={[styles.statusText, user?.verificationStatus === 'verified' ? styles.statusTextGood : null]}>
                {user?.verificationStatus}
              </Text>
            </View>
          </View>
        </Card>

        {error ? <Banner tone="info" message={error} /> : null}

        <AuthField label="Full name" value={name} onChangeText={setName} placeholder="John Doe" />
        <AuthField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+234..." />
        <AuthField
          label="Agency / Business name"
          value={businessName}
          onChangeText={setBusinessName}
          placeholder="Prime Realty Ltd."
        />
        <AuthField
          label="Primary location"
          icon="📍"
          value={primaryLocation}
          onChangeText={setPrimaryLocation}
          placeholder="e.g. Ikoyi, Lagos"
        />

        <Button label="Save changes" onPress={handleSave} loading={submitting} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  loading: { padding: spacing.lg, gap: spacing.md },
  emailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  emailLabel: { fontSize: 12, color: colors.textMuted },
  emailValue: { fontSize: 15, color: colors.text, marginTop: 2 },
  statusPill: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  statusGood: { backgroundColor: '#e8f9f1' },
  statusPending: { backgroundColor: colors.surfaceLow },
  statusText: { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'capitalize' },
  statusTextGood: { color: colors.emeraldDark },
});
