import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { Banner, Button } from '@/components/ui';
import { PLAN_DISPLAY, type PlanTier } from '@/lib/plans';
import { colors, radius, spacing } from '@/theme';

// Port of web/src/app/agent/upgrade/page.tsx. Difference in mechanism: web
// redirects the whole tab to KoraPay's checkout URL. Native opens it in the
// system browser instead, because the plan is activated by a server-to-server
// webhook — the app only needs the user to complete payment, then refetch.
export default function UpgradeScreen() {
  const { bottom } = useSafeAreaInsets();
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [checkingOut, setCheckingOut] = useState<PlanTier | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentTier = (user?.planTier ?? 'free') as PlanTier;

  async function subscribe(tier: 'basic' | 'premium') {
    setError(null);
    setCheckingOut(tier);
    try {
      const { checkoutUrl } = await api.initiateCheckout(tier);
      const canOpen = await Linking.canOpenURL(checkoutUrl);
      if (!canOpen) throw new Error('Cannot open the checkout link');
      await Linking.openURL(checkoutUrl);

      // The webhook that activates the plan is server-to-server and can lag
      // a few seconds behind the browser hand-off; a single delayed refetch
      // picks it up without building polling (same approach as web).
      setTimeout(() => {
        refreshUser()
          .then(() => toast.show('Plan status refreshed', 'info'))
          .catch(() => {});
      }, 15000);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not start checkout. Please try again.');
    } finally {
      setCheckingOut(null);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottom }]}>
      <View style={{ gap: 2 }}>
        <Text style={styles.title}>Upgrade Your Plan</Text>
        <Text style={styles.subtitle}>More listings, priority placement, and reach — pick what fits.</Text>
      </View>

      {user && (
        <Text style={styles.current}>
          Your current plan: <Text style={styles.currentStrong}>{PLAN_DISPLAY[currentTier].name}</Text>
          {user.planExpiresAt ? ` — active until ${new Date(user.planExpiresAt).toLocaleDateString()}` : ''}
        </Text>
      )}

      {error ? <Banner tone="info" message={error} /> : null}

      <View style={styles.afterPaymentNote}>
        <Text style={styles.afterPaymentText}>
          Payment opens in your browser. Once it&apos;s done, come back and pull to refresh your plan on the
          Account tab.
        </Text>
      </View>

      {(Object.keys(PLAN_DISPLAY) as PlanTier[]).map((tier) => {
        const plan = PLAN_DISPLAY[tier];
        const isCurrent = currentTier === tier;
        const isPremium = tier === 'premium';

        return (
          <View key={tier} style={[styles.planCard, isPremium && styles.planCardPremium]}>
            {isPremium && (
              <View style={styles.ribbon}>
                <Text style={styles.ribbonText}>Best value</Text>
              </View>
            )}

            <View>
              <Text style={styles.planName}>{plan.name}</Text>
              <Text style={styles.planPrice}>{plan.price}</Text>
              <Text style={styles.planPeriod}>{plan.period}</Text>
            </View>

            <View style={{ gap: spacing.sm }}>
              {plan.features.map((feature) => (
                <View key={feature} style={styles.featureRow}>
                  <Text style={styles.featureTick}>✓</Text>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            {tier === 'free' ? (
              <View style={styles.defaultPill}>
                <Text style={styles.defaultPillText}>{isCurrent ? 'Current Plan' : 'Default plan'}</Text>
              </View>
            ) : isCurrent ? (
              <View style={styles.defaultPill}>
                <Text style={styles.defaultPillText}>Current Plan</Text>
              </View>
            ) : (
              <Button
                label={`Subscribe — ${plan.price}`}
                onPress={() => void subscribe(tier as 'basic' | 'premium')}
                loading={checkingOut === tier}
                variant={isPremium ? 'primary' : 'secondary'}
              />
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  subtitle: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  current: { fontSize: 14, color: colors.textMuted },
  currentStrong: { fontWeight: '800', color: colors.trustBlue },
  afterPaymentNote: { backgroundColor: '#fdf6e3', borderRadius: radius.md, borderWidth: 1, borderColor: '#e9c349', padding: spacing.md },
  afterPaymentText: { fontSize: 12, color: '#4e3d00', lineHeight: 18 },
  planCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    overflow: 'hidden',
  },
  planCardPremium: { borderWidth: 2, borderColor: colors.trustBlue },
  ribbon: {
    position: 'absolute',
    right: 0,
    top: 0,
    backgroundColor: colors.gold,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderBottomLeftRadius: radius.md,
  },
  ribbonText: { fontSize: 10, fontWeight: '800', color: '#3b2f00' },
  planName: { fontSize: 18, fontWeight: '700', color: colors.text },
  planPrice: { fontSize: 26, fontWeight: '800', color: colors.trustBlue, marginTop: 4 },
  planPeriod: { fontSize: 12, color: colors.textMuted },
  featureRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  featureTick: { color: colors.emerald, fontWeight: '800', fontSize: 14 },
  featureText: { flex: 1, fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  defaultPill: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  defaultPillText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
});
