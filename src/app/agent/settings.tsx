import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { replaceToken } from '@/lib/tokenStorage';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { AuthField, PasswordField } from '@/components/AuthField';
import { Banner, Button, Card } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

// Port of web/src/app/agent/settings/page.tsx — email preferences, change
// password, and the delete-account danger zone (same typed confirmation
// phrase). The web's `<input type=checkbox>` becomes a native Switch.
const DELETE_CONFIRM_PHRASE = 'delete my account';

export default function SettingsScreen() {
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { user, setUser, logout } = useAuth();
  const toast = useToast();

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottom }]} keyboardShouldPersistTaps="handled">
        <EmailPreferences user={user} setUser={setUser} toast={toast} />
        <PasswordSection toast={toast} />
        <DangerZone
          onDeleted={async () => {
            await logout();
            toast.show('Account deleted');
            router.replace('/(tabs)');
          }}
          toast={toast}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function EmailPreferences({
  user,
  setUser,
  toast,
}: {
  user: ReturnType<typeof useAuth>['user'];
  setUser: ReturnType<typeof useAuth>['setUser'];
  toast: ReturnType<typeof useToast>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  async function toggle(checked: boolean) {
    setError(null);
    setSaving(true);
    try {
      const res = await api.updateProfile({ emailMarketingOptIn: checked });
      setUser(res.user);
      toast.show(checked ? 'You’ll be emailed about new listings' : 'New-listing emails turned off', 'success');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not save your preference.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card style={{ gap: spacing.md }}>
      <View>
        <Text style={styles.sectionTitle}>Email preferences</Text>
        <Text style={styles.sectionSubtitle}>Control what EstateAI emails you about.</Text>
      </View>

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.switchLabel}>Email me when a new property is listed on EstateAI.</Text>
          <Text style={styles.switchHint}>Off by default. You can turn this off again at any time.</Text>
        </View>
        <Switch
          value={user.emailMarketingOptIn}
          onValueChange={toggle}
          disabled={saving}
          trackColor={{ true: colors.emerald, false: colors.surfaceHigh }}
          thumbColor={colors.white}
        />
      </View>

      {error ? <Banner tone="info" message={error} /> : null}
    </Card>
  );
}

function PasswordSection({ toast }: { toast: ReturnType<typeof useToast> }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    if (!currentPassword) return setError('Enter your current password.');
    if (newPassword.length < 8) return setError('New password must be at least 8 characters.');
    setSubmitting(true);
    try {
      const { token } = await api.changePassword({ currentPassword, newPassword });
      if (token) await replaceToken(token);
      setCurrentPassword('');
      setNewPassword('');
      toast.show('Password updated', 'success');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not change your password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card style={{ gap: spacing.md }}>
      <View>
        <Text style={styles.sectionTitle}>Change password</Text>
        <Text style={styles.sectionSubtitle}>You&apos;ll need your current password to set a new one.</Text>
      </View>

      <PasswordField label="Current password" value={currentPassword} onChangeText={setCurrentPassword} />
      <PasswordField label="New password" value={newPassword} onChangeText={setNewPassword} placeholder="At least 8 characters" />

      {error ? <Banner tone="info" message={error} /> : null}

      <Button label="Update password" onPress={handleSubmit} loading={submitting} />
    </Card>
  );
}

function DangerZone({ onDeleted, toast }: { onDeleted: () => void; toast: ReturnType<typeof useToast> }) {
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.deleteAccount(password);
      onDeleted();
    } catch (err) {
      toast.show(err instanceof ApiClientError ? err.message : 'Could not delete your account', 'error');
      setDeleting(false);
    }
  }

  function startDelete() {
    // Native confirmation first — typing the phrase is the second gate, and
    // the destructive action deserves both on a phone where taps are easy to
    // misfire.
    Alert.alert(
      'Delete account?',
      'This permanently deletes your account, all your listings, and your listing performance data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Continue', style: 'destructive', onPress: () => setConfirmText(' ') },
      ],
    );
  }

  return (
    <View style={styles.danger}>
      <Text style={styles.dangerTitle}>Delete account</Text>
      <Text style={styles.dangerBody}>
        This permanently deletes your account, all of your listings, and your listing performance data. This
        cannot be undone.
      </Text>

      {confirmText === '' ? (
        <Pressable onPress={startDelete} accessibilityRole="button" style={styles.dangerButton}>
          <Text style={styles.dangerButtonText}>Delete my account</Text>
        </Pressable>
      ) : (
        <View style={{ gap: spacing.sm }}>
          <AuthField
            label={`Type "${DELETE_CONFIRM_PHRASE}" to confirm`}
            value={confirmText === ' ' ? '' : confirmText}
            onChangeText={setConfirmText}
            autoCapitalize="none"
          />
          <PasswordField label="Your password" value={password} onChangeText={setPassword} />
          <View style={styles.dangerActions}>
            <Button label="Cancel" variant="secondary" onPress={() => {
                setConfirmText('');
                setPassword('');
              }}
              style={{ flex: 1 }}
            />
            <Button
              label="Permanently delete"
              onPress={handleDelete}
              loading={deleting}
              disabled={confirmText.trim() !== DELETE_CONFIRM_PHRASE || !password}
              style={{ flex: 1, backgroundColor: colors.error, borderColor: colors.error }}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  sectionSubtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchLabel: { fontSize: 14, color: colors.text, lineHeight: 20 },
  switchHint: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  danger: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(186,26,26,0.4)',
    backgroundColor: 'rgba(186,26,26,0.04)',
    padding: spacing.lg,
    gap: spacing.md,
  },
  dangerTitle: { fontSize: 17, fontWeight: '700', color: colors.error },
  dangerBody: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  dangerButton: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  dangerButtonText: { color: colors.error, fontWeight: '700', fontSize: 13 },
  dangerActions: { flexDirection: 'row', gap: spacing.sm },
});
