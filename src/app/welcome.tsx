import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { markWelcomeSeen } from '@/lib/welcome';
import { colors, radius, spacing } from '@/theme';

// Shown once, to a first-time visitor who is not signed in. It says in a few
// lines what EstateAI does, then offers two ways forward.
const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'search',
    title: 'Search the way you talk',
    text: 'Type “3 bedroom apartment in Lekki” and we find it. No long forms.',
  },
  {
    icon: 'sparkle',
    title: 'List in minutes with AI',
    text: 'Describe your property in your own words and AI writes the listing for you.',
  },
  {
    icon: 'verified',
    title: 'Trusted agents and owners',
    text: 'Reach people who are looking for a place right now.',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();

  // Leave the welcome screen for good, then land on the homepage. Signing up
  // is opened on top of the homepage so "back" still has somewhere to go.
  async function finish(next: 'browse' | 'signup' | 'login') {
    await markWelcomeSeen();
    router.replace('/(tabs)');
    if (next === 'signup') router.push('/(auth)/register');
    if (next === 'login') router.push('/(auth)/login');
  }

  return (
    <ImageBackground
      source={require('../../assets/images/hero-skyline-night.jpg')}
      style={styles.fill}
      resizeMode="cover"
    >
      <View style={styles.overlay}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: top + spacing.xxl, paddingBottom: bottom + spacing.xl }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.header}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.icon}
              accessibilityRole="image"
              accessibilityLabel="EstateAI"
            />
            <Text style={styles.title} accessibilityRole="header">
              Welcome to EstateAI
            </Text>
            <Text style={styles.subtitle}>
              Find, list and rent or sell property across Nigeria, made simple with AI.
            </Text>
          </View>

          <View style={styles.features}>
            {FEATURES.map((feature) => (
              <View key={feature.title} style={styles.featureRow}>
                <View style={styles.featureIcon}>
                  <Icon name={feature.icon} color={colors.emerald} size={22} />
                </View>
                <View style={styles.featureText}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureBody}>{feature.text}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => finish('signup')}
              style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            >
              <Text style={styles.primaryLabel}>Sign up to list a property</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => finish('browse')}
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryLabel}>Skip to browse properties</Text>
            </Pressable>
            <Pressable accessibilityRole="link" onPress={() => finish('login')} hitSlop={8}>
              <Text style={styles.loginLink}>
                Already have an account? <Text style={styles.loginLinkStrong}>Log in</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#020828' },
  overlay: { flex: 1, backgroundColor: 'rgba(2, 8, 40, 0.82)' },
  content: { flexGrow: 1, paddingHorizontal: spacing.xl, justifyContent: 'space-between', gap: spacing.xxl },
  header: { alignItems: 'center', gap: spacing.md },
  icon: { width: 84, height: 84, borderRadius: 20 },
  title: { fontSize: 30, fontWeight: '800', color: colors.white, letterSpacing: -0.5, textAlign: 'center' },
  subtitle: { fontSize: 16, lineHeight: 23, color: 'rgba(255,255,255,0.8)', textAlign: 'center', maxWidth: 320 },
  features: { gap: spacing.lg },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1, gap: 2 },
  featureTitle: { fontSize: 16, fontWeight: '700', color: colors.white },
  featureBody: { fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.72)' },
  actions: { gap: spacing.md, alignItems: 'stretch' },
  primary: {
    backgroundColor: colors.emerald,
    borderRadius: radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryLabel: { color: colors.white, fontSize: 16, fontWeight: '800' },
  secondary: {
    borderRadius: radius.lg,
    paddingVertical: 15,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  secondaryLabel: { color: colors.white, fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.85 },
  loginLink: { textAlign: 'center', color: 'rgba(255,255,255,0.75)', fontSize: 14, paddingVertical: spacing.xs },
  loginLinkStrong: { color: colors.white, fontWeight: '700' },
});
