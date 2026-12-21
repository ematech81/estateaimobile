import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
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

  const [pendingReference, setPendingReference] = useState<string | null>(null);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // An expired pass stays stored on the account, so check the date too —
  // otherwise it would still read as current and couldn't be bought again.
  const [openedAt] = useState(() => Date.now());
  const planActive = Boolean(user?.planExpiresAt && new Date(user.planExpiresAt).getTime() > openedAt);
  const currentTier = (planActive ? (user?.planTier ?? 'free') : 'free') as PlanTier;

  const checkPayment = useCallback(async () => {
    if (!pendingReference) return;
    setCheckingPayment(true);
    try {
      const { status, plan } = await api.getPaymentStatus(pendingReference);
      if (status === 'success') {
        await refreshUser();
        setPendingReference(null);
        toast.show(`Payment successful. Your ${PLAN_DISPLAY[plan].name} plan is active.`, 'success');
      } else if (status === 'failed') {
        setPendingReference(null);
        setError('That payment did not go through. You can try again below.');
      }
    } catch {
      // Stay pending: the next return to the app, or the button, tries again.
    } finally {
      setCheckingPayment(false);
    }
  }, [pendingReference, refreshUser, toast]);

  // Payment happens in the browser, so check as soon as the app is back.
  useEffect(() => {
    if (!pendingReference) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkPayment();
    });
    return () => subscription.remove();
  }, [pendingReference, checkPayment]);

  function confirmCancel() {
    Alert.alert(
      `Cancel your ${PLAN_DISPLAY[currentTier].name} plan?`,
      'It ends now, and the remaining time is not refunded.',
      [
        { text: 'Keep plan', style: 'cancel' },
        { text: 'Cancel plan', style: 'destructive', onPress: () => void cancelPlan() },
      ],
    );
  }

  async function cancelPlan() {
    setError(null);
    setCancelling(true);
    try {
      await api.cancelPlan();
      await refreshUser();
      toast.show('Your plan has been cancelled', 'success');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not cancel the plan. Please try again.');
    } finally {
      setCancelling(false);
    }
  }

  async function subscribe(tier: 'basic' | 'premium') {
    setError(null);
    setCheckingOut(tier);
    try {
      const { checkoutUrl, reference } = await api.initiateCheckout(tier);
      const canOpen = await Linking.canOpenURL(checkoutUrl);
      if (!canOpen) throw new Error('Cannot open the checkout link');
      setPendingReference(reference);
      await Linking.openURL(checkoutUrl);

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
          {planActive && user.planExpiresAt ? ` — active until ${new Date(user.planExpiresAt).toLocaleDateString()}` : ''}
        </Text>
      )}

      {error ? <Banner tone="info" message={error} /> : null}

      {planActive && currentTier !== 'free' && (
        <View style={{ gap: spacing.sm }}>
          <Button label="Cancel plan" onPress={confirmCancel} loading={cancelling} variant="secondary" />
          <Text style={styles.subtitle}>Plans are one-time payments. You are never charged automatically.</Text>
        </View>
      )}

      <View style={styles.afterPaymentNote}>
        <Text style={styles.afterPaymentText}>
          {pendingReference
            ? 'Waiting for your payment. Finish it in the browser, then come back here.'
            : 'Payment opens in your browser. Once it\u2019s done, come back to this screen.'}
        </Text>
      </View>
      {pendingReference ? (
        <Button label="Check payment" onPress={() => void checkPayment()} loading={checkingPayment} variant="secondary" />
      ) : null}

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
