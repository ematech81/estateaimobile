import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, type ListingQuota } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

// Every "List property" button goes through here. If the agent has used up
// this month's allowance on their plan, a pop-up explains it and offers an
// upgrade instead of opening an empty form. The server still enforces the
// limit when the listing is sent; this only saves people the wasted effort.
interface ListingGate {
  // Open the new-listing screen, or the upgrade pop-up when the plan is full.
  startListing: () => Promise<void>;
  // Show the pop-up now (the server said no while submitting).
  showLimit: () => Promise<void>;
  openLimit: (quota: ListingQuota) => void;
}

const ListingGateContext = createContext<ListingGate | null>(null);

export function useListingGate(): ListingGate {
  const gate = useContext(ListingGateContext);
  if (!gate) throw new Error('useListingGate must be used inside <ListingGateProvider>');
  return gate;
}

export function ListingGateProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [quota, setQuota] = useState<ListingQuota | null>(null);

  const openLimit = useCallback((q: ListingQuota) => setQuota(q), []);

  const startListing = useCallback(async () => {
    if (isAuthenticated) {
      try {
        const q = await api.getListingQuota();
        if (!q.canList) {
          setQuota(q);
          return;
        }
      } catch {
        // Could not check (offline, say): let them through. The server decides when it is sent.
      }
    }
    // Signed-out visitors land on the form's own "Sign in to list a property" screen.
    router.push('/listing/new');
  }, [isAuthenticated, router]);

  const showLimit = useCallback(async () => {
    try {
      setQuota(await api.getListingQuota());
    } catch {
      // The form already shows the server's message.
    }
  }, []);

  const value = useMemo(() => ({ startListing, showLimit, openLimit }), [startListing, showLimit, openLimit]);

  return (
    <ListingGateContext.Provider value={value}>
      {children}
      <LimitDialog
        quota={quota}
        onClose={() => setQuota(null)}
        onUpgrade={() => {
          setQuota(null);
          router.push('/agent/upgrade');
        }}
      />
    </ListingGateContext.Provider>
  );
}

function LimitDialog({
  quota,
  onClose,
  onUpgrade,
}: {
  quota: ListingQuota | null;
  onClose: () => void;
  onUpgrade: () => void;
}) {
  const limit = quota?.limit ?? 0;
  const resets = quota
    ? new Date(quota.resetsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
    : '';
  const next =
    quota?.tier === 'free'
      ? 'Basic (NGN 5,000) gives you 5 listings a month, and Premium (NGN 15,000) gives you unlimited listings.'
      : 'Premium (NGN 15,000) gives you unlimited listings.';

  return (
    <Modal visible={!!quota} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose}>
        {/* Swallow taps inside the card so only the backdrop closes it. */}
        <Pressable style={styles.card} onPress={() => undefined} accessibilityViewIsModal>
          <Text style={styles.badge}>⭐</Text>
          <Text style={styles.title} accessibilityRole="header">
            You&apos;ve used all your listings this month
          </Text>
          <Text style={styles.body}>
            Your {quota?.planName} plan allows {limit} listing{limit === 1 ? '' : 's'} a month, and you&apos;ve listed{' '}
            {quota?.used}. Upgrade to add more properties now. {next}
          </Text>
          <Text style={styles.note}>Your allowance also resets on {resets}.</Text>
          <View style={styles.actions}>
            <Button label="Upgrade plan" onPress={onUpgrade} />
            <Button label="Not now" variant="secondary" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  badge: { fontSize: 28 },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  body: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
  note: { fontSize: 13, color: colors.textMuted },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
