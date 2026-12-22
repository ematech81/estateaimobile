import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Linking, ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { AuthField, PasswordField } from '@/components/AuthField';
import { Banner, Button } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { colors, radius, spacing } from '@/theme';

const SITE_URL = 'https://www.estateai.com.ng';

type Role = 'agent' | 'agency' | 'owner';

const ROLES: { value: Role; label: string }[] = [
  { value: 'agent', label: 'Agent' },
  { value: 'agency', label: 'Agency' },
  { value: 'owner', label: 'Owner' },
];

// Card heading and submit button both track the selected role, so
// "Register Agency" doesn't show up while "Owner" is selected (same as web).
const REGISTER_COPY: Record<Role, { heading: string; button: string }> = {
  agent: { heading: 'Agent Registration', button: 'Register as Agent' },
  agency: { heading: 'Agency Registration', button: 'Register Agency' },
  owner: { heading: 'Owner Registration', button: 'Register as Owner' },
};

// Port of web/src/app/register/page.tsx — the Phase 1 supply-side landing
// page. Same hero copy, same role switcher, same fields and the same
// role-dependent labels ("Agency Name" required for agencies).
export default function RegisterScreen() {
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { login } = useAuth();
  const [role, setRole] = useState<Role>('agent');
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [primaryLocation, setPrimaryLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);

    // Mirrors api/src/modules/auth/auth.validation.ts, with the extra
    // required-ness the web form applies per role.
    if (name.trim().length < 2) return setError('Enter your full name.');
    if (role === 'agency' && businessName.trim().length < 2) return setError('Enter your agency name.');
    if (phone.trim().length < 7) return setError('Enter your phone number.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');

    setSubmitting(true);
    try {
      const { token, user } = await api.register({
        email: email.trim().toLowerCase(),
        password,
        name: name.trim(),
        role,
        phone: phone.trim() || undefined,
        businessName: businessName.trim() || undefined,
        primaryLocation: primaryLocation.trim() || undefined,
      });
      await login(token, user);
      // Web goes to /verify-email straight after registering — same here,
      // since the email is now unverified.
      router.replace('/(auth)/verify-email');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <ImageBackground
          source={require('../../../assets/images/hero-skyline-night.jpg')}
          style={styles.hero}
          resizeMode="cover"
        >
          <View style={styles.heroOverlay} />
          <View style={styles.heroGlowGreen} />

          <View style={[styles.heroContent, { paddingBottom: spacing.lg + bottom }]}>
            <View style={styles.brandRow}>
              <Logo height={32} onDark />
            </View>

            <Text style={styles.heroHeading}>List Your Property Where Global Buyers Are Already Searching</Text>
            <Text style={styles.heroBody}>
              Join the growing network of real estate agents, agencies, and property owners — Nigerian
              and international — putting listings in front of buyers with AI-assisted tools built for
              how people actually search.
            </Text>

            <View style={styles.chips}>
              <View style={styles.chip}>
                <Text style={styles.chipIconGreen}>✓</Text>
                <Text style={styles.chipText}>AI-Assisted Listing</Text>
              </View>
              <View style={styles.chip}>
                <Text style={styles.chipIconGold}>🌐</Text>
                <Text style={styles.chipText}>Global Exposure</Text>
              </View>
            </View>

            {/* Registration card */}
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <Text style={styles.cardTitle}>{REGISTER_COPY[role].heading}</Text>
                <Text style={styles.cardSubtitle}>Start connecting with global buyers today.</Text>
              </View>

              {/* Role selector — required by the backend (agent | agency | owner) and
                  Phase 1 explicitly targets individual owners too. */}
              <View style={styles.roleBlock}>
                <Text style={styles.roleLabel}>I am registering as a...</Text>
                <View style={styles.roleRow}>
                  {ROLES.map((r) => {
                    const active = role === r.value;
                    return (
                      <Pressable
                        key={r.value}
                        onPress={() => setRole(r.value)}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                        style={[styles.roleButton, active && styles.roleButtonActive]}
                      >
                        <Text style={[styles.roleText, active && styles.roleTextActive]}>{r.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <AuthField label="Full Name" placeholder="John Doe" value={name} onChangeText={setName} />

              <AuthField
                label={role === 'agency' ? 'Agency Name' : 'Agency / Business Name (optional)'}
                placeholder="Prime Realty Ltd."
                value={businessName}
                onChangeText={setBusinessName}
              />

              <AuthField
                label="Phone Number"
                placeholder="+234..."
                keyboardType="phone-pad"
                autoComplete="tel"
                value={phone}
                onChangeText={setPhone}
              />

              <AuthField
                label="Email Address"
                placeholder="agent@agency.com"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                value={email}
                onChangeText={setEmail}
              />

              <PasswordField
                label="Password"
                placeholder="At least 8 characters"
                value={password}
                onChangeText={setPassword}
              />

              <AuthField
                label="Primary Location"
                icon="📍"
                placeholder="e.g. Ikoyi, Lagos"
                value={primaryLocation}
                onChangeText={setPrimaryLocation}
              />

              {error ? <Banner tone="info" message={error} /> : null}

              <Text style={styles.legal}>
                By creating an account you agree to our{' '}
                <Text accessibilityRole="link" style={styles.footerLink} onPress={() => void Linking.openURL(`${SITE_URL}/terms`)}>
                  Terms of Service
                </Text>{' '}
                and acknowledge our{' '}
                <Text accessibilityRole="link" style={styles.footerLink} onPress={() => void Linking.openURL(`${SITE_URL}/privacy`)}>
                  Privacy Policy
                </Text>
                .
              </Text>

              <Button label={REGISTER_COPY[role].button} onPress={handleSubmit} loading={submitting} />

              <Text style={styles.footer}>
                Already have an account?{' '}
                <Link href="/(auth)/login" style={styles.footerLink}>
                  Sign in
                </Link>
              </Text>
            </View>
          </View>
        </ImageBackground>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  legal: { fontSize: 12, lineHeight: 18, textAlign: 'center', color: colors.textMuted },
  flex: { flex: 1, backgroundColor: colors.trustBlue },
  scroll: { flexGrow: 1 },
  hero: { flex: 1, overflow: 'hidden' },
  heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15,23,42,0.84)' },
  heroGlowGreen: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(16,185,129,0.10)',
  },
  heroContent: { padding: spacing.lg, paddingTop: spacing.xxl + spacing.lg, gap: spacing.md },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heroHeading: { fontSize: 27, fontWeight: '800', color: colors.white, lineHeight: 34, letterSpacing: -0.5, marginTop: spacing.sm },
  heroBody: { fontSize: 14, lineHeight: 21, color: '#bec6e0' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipIconGreen: { color: colors.emerald, fontWeight: '800' },
  chipIconGold: { color: colors.gold },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.white },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  cardHead: { gap: 4 },
  cardTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  cardSubtitle: { fontSize: 14, color: colors.textMuted },
  roleBlock: { gap: 6 },
  roleLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  roleRow: { flexDirection: 'row', gap: spacing.sm },
  roleButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  roleButtonActive: { backgroundColor: colors.trustBlue, borderColor: colors.trustBlue },
  roleText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  roleTextActive: { color: colors.white },
  footer: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  footerLink: { fontWeight: '700', color: colors.trustBlue },
});
