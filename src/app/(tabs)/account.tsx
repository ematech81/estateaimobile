import { Pressable, ScrollView, StyleSheet, Text, View, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { Banner, Button, Card } from '@/components/ui';
import { profileCompletionPercent } from '@/lib/profileCompletion';
import { PLAN_DISPLAY, type PlanTier } from '@/lib/plans';
import { colors, radius, spacing } from '@/theme';

// Account hub — the mobile equivalent of the web sidebar's Profile / Settings
// / Upgrade links plus the top-of-page account identity. Each row pushes the
// corresponding screen.
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://www.estateai.com.ng';

export default function AccountScreen() {
  const router = useRouter();
  const { user, logout, isBootstrapping } = useAuth();
  const toast = useToast();

  if (isBootstrapping) return null;

  if (!user) {
    return (
      <View style={styles.signedOut}>
        <Text style={styles.signedOutTitle}>You&apos;re browsing as a guest</Text>
        <Text style={styles.signedOutBody}>
          Sign in to list properties, see your leads and manage your listings.
        </Text>
        <Button label="Sign in" onPress={() => router.push('/(auth)/login')} />
        <Button label="Create an agent account" variant="secondary" onPress={() => router.push('/(auth)/register')} />
        <LegalLinks />
      </View>
    );
  }

  const tier = (user.planTier ?? 'free') as PlanTier;
  const completion = profileCompletionPercent(user);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {!user.emailVerified && (
        <Banner
          tone="info"
          message="Your email isn't verified yet. Tap Verify email to enter the code we sent you."
        />
      )}

      <Card style={{ gap: spacing.xs }}>
        <View style={styles.avatarRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user.businessName || user.name).charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {user.businessName || user.name}
            </Text>
            {user.businessName ? <Text style={styles.meta}>{user.name}</Text> : null}
            <Text style={styles.meta} numberOfLines={1}>
              {user.email}
            </Text>
          </View>
        </View>

        <View style={styles.badgeRow}>
          <Badge text={PLAN_DISPLAY[tier].name} tone="plan" />
          <Badge text={user.role} />
          <Badge
            text={user.verificationStatus}
            tone={user.verificationStatus === 'verified' ? 'good' : 'muted'}
          />
          <Badge text={user.emailVerified ? 'email verified' : 'email unverified'} tone={user.emailVerified ? 'good' : 'muted'} />
        </View>

        <View style={styles.completionTrack}>
          <View style={[styles.completionFill, { width: `${completion}%` }]} />
        </View>
        <Text style={styles.completionText}>{completion}% profile complete</Text>
      </Card>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Row icon="🧾" label="Profile" hint="Name, phone, business, location" onPress={() => router.push('/agent/profile')} />
        <Divider />
        <Row
          icon="✉️"
          label="Verify email"
          hint={user.emailVerified ? 'Verified' : 'Enter your code'}
          onPress={() => router.push('/(auth)/verify-email')}
        />
        <Divider />
        <Row icon="🔖" label="Saved searches" hint="Searches and email alerts" onPress={() => router.push('/agent/saved-searches')} />
        <Divider />
        <Row icon="📊" label="Analytics & performance" onPress={() => router.push('/(tabs)/performance')} />
        <Divider />
        <Row icon="⭐" label="Upgrade plan" hint={`Current: ${PLAN_DISPLAY[tier].name}`} onPress={() => router.push('/agent/upgrade')} />
        <Divider />
        <Row icon="⚙️" label="Settings" hint="Email preferences, password, delete" onPress={() => router.push('/agent/settings')} />
      </Card>

      <Button
        label="Sign out"
        variant="secondary"
        onPress={async () => {
          await logout();
          toast.show('Signed out');
          router.replace('/(tabs)');
        }}
      />
      <LegalLinks />
    </ScrollView>
  );
}

// Google Play expects the privacy policy to be reachable inside the app.
function LegalLinks() {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xl, paddingVertical: spacing.md }}>
      {([['Privacy policy', 'privacy'], ['Terms of use', 'terms']] as const).map(([label, path]) => (
        <Pressable key={path} accessibilityRole="link" hitSlop={8} onPress={() => void Linking.openURL(`${WEB_URL}/${path}`)}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.emeraldDark }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Row({ icon, label, hint, onPress }: { icon: string; label: string; hint?: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hint ? `${label}, ${hint}` : label}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceLow }]}
    >
      <Text style={styles.rowIcon}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Text style={styles.rowChevron}>›</Text>
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

function Badge({ text, tone }: { text: string; tone?: 'good' | 'muted' | 'plan' }) {
  const palette =
    tone === 'good'
      ? { bg: '#e8f9f1', fg: colors.emeraldDark }
      : tone === 'plan'
        ? { bg: '#fdf6e3', fg: '#8a6d1f' }
        : { bg: colors.surfaceLow, fg: tone === 'muted' ? colors.textMuted : colors.trustBlue };
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.trustBlue, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: '800' },
  name: { fontSize: 19, fontWeight: '800', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  badgeRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm, flexWrap: 'wrap' },
  badge: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  completionTrack: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceHigh, overflow: 'hidden', marginTop: spacing.md },
  completionFill: { height: 8, borderRadius: 4, backgroundColor: colors.emerald },
  completionText: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  rowIcon: { fontSize: 17, width: 22, textAlign: 'center' },
  rowLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  rowHint: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  rowChevron: { fontSize: 22, color: colors.textMuted },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: spacing.lg + 22 + spacing.md },
  signedOut: { flex: 1, backgroundColor: colors.surface, padding: spacing.xl, gap: spacing.md, justifyContent: 'center' },
  signedOutTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  signedOutBody: { fontSize: 14, color: colors.textMuted, lineHeight: 20, marginBottom: spacing.sm },
});
