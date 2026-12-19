import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { MetricCard, SkeletonCard } from '@/components/MetricCard';
import { Banner } from '@/components/ui';
import { profileCompletionPercent } from '@/lib/profileCompletion';
import { colors, radius, spacing } from '@/theme';
import type { Property } from '@/types/property';

// Port of web/src/app/agent/dashboard/page.tsx — welcome header, the three
// summary tiles (active listings / 30-day views / profile completion),
// email-verification banner, and the agent's listings with the same status
// language (Live / Pending / Sold / Rented / Unavailable / Removed).
const STATUS_META: Record<Property['status'], { label: string; icon: string; tone: 'good' | 'warn' | 'muted' | 'bad' }> = {
  active: { label: 'Live', icon: '●', tone: 'good' },
  pending_review: { label: 'Pending', icon: '◔', tone: 'warn' },
  draft: { label: 'Draft', icon: '✎', tone: 'muted' },
  inactive: { label: 'Unavailable', icon: '◌', tone: 'bad' },
};

const UNAVAILABLE_LABEL = { sold: 'Sold', rented: 'Rented', withdrawn: 'Unavailable', removed: 'Removed' } as const;

export default function DashboardScreen() {
  const router = useRouter();
  const { user, isBootstrapping, setUser } = useAuth();
  const toast = useToast();

  const [listings, setListings] = useState<Property[] | null>(null);
  const [viewCount, setViewCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.getMyListings();
      setListings(res.listings);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load your listings.');
      setListings([]);
    }
    // Performance failing shouldn't block the rest of the dashboard — the
    // metric stays blank rather than erroring the page (same as web).
    try {
      const perf = await api.getMyPerformance(30);
      setViewCount(perf.totals.views);
    } catch {
      /* leave blank */
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!isBootstrapping && user) void load();
    }, [isBootstrapping, user, load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function toggleAvailability(listing: Property) {
    const nextAvailable = listing.status !== 'active';
    try {
      const res = nextAvailable
        ? await api.setListingAvailability(listing._id, { available: true })
        : await api.setListingAvailability(listing._id, { available: false, reason: 'withdrawn' });
      setListings((prev) => prev?.map((l) => (l._id === listing._id ? res.listing : l)) ?? prev);
      toast.show(nextAvailable ? 'Listing is live again' : 'Listing withdrawn', 'success');
    } catch (err) {
      toast.show(err instanceof ApiClientError ? err.message : 'Could not update this listing', 'error');
    }
  }

  async function verifyEmailNow() {
    try {
      const res = await api.resendVerification();
      toast.show(res.message, 'info');
    } catch (err) {
      toast.show(err instanceof ApiClientError ? err.message : 'Could not send a code', 'error');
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
        <Text style={styles.centreText}>Sign in to see your dashboard.</Text>
        <Pressable onPress={() => router.push('/(auth)/login')} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Sign in</Text>
        </Pressable>
      </View>
    );
  }

  const activeCount = listings?.filter((l) => l.status === 'active').length ?? null;
  const completion = profileCompletionPercent(user);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.trustBlue} />}
    >
      {!user.emailVerified && (
        <Pressable onPress={verifyEmailNow} accessibilityRole="button" style={styles.verifyBanner}>
          <Text style={styles.verifyTitle}>Verify your email</Text>
          <Text style={styles.verifyBody}>
            We haven&apos;t confirmed <Text style={styles.verifyEmail}>{user.email}</Text> yet. Tap here to send a
            new code — or enter one now.
          </Text>
          <Pressable
            onPress={() => router.push('/(auth)/verify-email')}
            accessibilityRole="button"
            style={styles.verifyAction}
          >
            <Text style={styles.verifyActionText}>Enter code →</Text>
          </Pressable>
        </Pressable>
      )}

      <View style={styles.header}>
        <Text style={styles.greeting}>Welcome back, {user.name.split(' ')[0]}</Text>
        <Text style={styles.subGreeting}>Here is the overview of your real estate portfolio.</Text>
      </View>

      {error ? <Banner tone="info" message={error} /> : null}

      <View style={styles.metricRow}>
        <MetricCard icon="🏠" label="Active Listings" value={activeCount} />
        <MetricCard icon="👁️" label="Views (30 days)" value={viewCount} />
      </View>

      {/* Profile completion — the same dark card as web. */}
      <View style={styles.completionCard}>
        <Text style={styles.completionLabel}>Profile Completion</Text>
        <Text style={styles.completionValue}>{completion}%</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${completion}%` }]} />
        </View>
        <Pressable onPress={() => router.push('/agent/profile')} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.completionLink}>Complete profile →</Text>
        </Pressable>
      </View>

      <View style={styles.listingsHead}>
        <Text style={styles.sectionTitle}>Your Listings</Text>
        <Pressable
          onPress={() => router.push('/agent/analytics')}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Text style={styles.sectionLink}>Analytics →</Text>
        </Pressable>
      </View>

      {listings === null ? (
        <View style={{ gap: spacing.md }}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : listings.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            You haven&apos;t listed a property yet. Describe one in your own words and let AI structure it for
            you.
          </Text>
          <Pressable onPress={() => router.push('/listing/new')} style={styles.primaryButton} accessibilityRole="button">
            <Text style={styles.primaryButtonText}>Create your first listing</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          {listings.map((listing) => (
            <AgentListingCard
              key={listing._id}
              listing={listing}
              onToggle={() => void toggleAvailability(listing)}
              onOpen={() => router.push(`/property/${listing._id}`)}
            />
          ))}
        </View>
      )}

      <Pressable
        onPress={() => router.push('/agent/upgrade')}
        accessibilityRole="button"
        style={styles.upgradeCard}
      >
        <Text style={styles.upgradeTitle}>Upgrade your plan</Text>
        <Text style={styles.upgradeBody}>More listings, priority placement and reach — pick what fits.</Text>
        <Text style={styles.upgradeLink}>See plans →</Text>
      </Pressable>
    </ScrollView>
  );
}

function AgentListingCard({ listing, onToggle, onOpen }: { listing: Property; onToggle: () => void; onOpen: () => void }) {
  const base = STATUS_META[listing.status];
  const label = listing.status === 'inactive' ? UNAVAILABLE_LABEL[listing.unavailableReason ?? 'withdrawn'] : base.label;
  const photo = listing.media[0];

  const toneColor =
    base.tone === 'good' ? colors.emeraldDark : base.tone === 'warn' ? '#735c00' : base.tone === 'bad' ? colors.error : colors.textMuted;
  const toneBg =
    base.tone === 'good' ? '#e8f9f1' : base.tone === 'warn' ? '#fdf6e3' : base.tone === 'bad' ? colors.errorBg : colors.surfaceLow;

  return (
    <View style={styles.listingCard}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${listing.title}`}>
        <View style={[styles.listingImageWrap, listing.status === 'inactive' && { opacity: 0.6 }]}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.listingImage} resizeMode="cover" />
          ) : (
            <View style={styles.listingImagePlaceholder}>
              <Text style={styles.placeholderIcon}>🖼️</Text>
            </View>
          )}
          <View style={[styles.statusBadge, { backgroundColor: toneBg }]}>
            <Text style={[styles.statusText, { color: toneColor }]}>
              {base.icon} {label}
            </Text>
          </View>
        </View>
      </Pressable>

      <View style={styles.listingBody}>
        <Text style={styles.listingPrice}>
          {listing.price.currency} {listing.price.amount.toLocaleString()}
        </Text>
        <Text style={styles.listingTitle} numberOfLines={2}>
          {listing.title}
        </Text>

        <View style={styles.listingFooter}>
          <Text style={styles.listingMeta} numberOfLines={1}>
            {listing.location.city} · {new Date(listing.createdAt).toLocaleDateString()}
          </Text>
          <View style={styles.listingActions}>
            <Pressable onPress={onToggle} accessibilityRole="button" hitSlop={8} style={styles.actionButton}>
              <Text style={styles.actionButtonText}>{listing.status === 'active' ? 'Withdraw' : 'Republish'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl, backgroundColor: colors.surface },
  centreText: { fontSize: 15, color: colors.textMuted },
  header: { gap: 2 },
  greeting: { fontSize: 25, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  subGreeting: { fontSize: 14, color: colors.textMuted },
  metricRow: { flexDirection: 'row', gap: spacing.md },
  completionCard: {
    backgroundColor: colors.trustBlue,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  completionLabel: { fontSize: 12, fontWeight: '600', color: '#cbd5e1' },
  completionValue: { fontSize: 24, fontWeight: '800', color: colors.white },
  progressTrack: { height: 10, borderRadius: 5, backgroundColor: '#334155', overflow: 'hidden', marginTop: spacing.xs },
  progressFill: { height: 10, borderRadius: 5, backgroundColor: colors.emerald },
  completionLink: { fontSize: 13, fontWeight: '600', color: '#6ffbbe', marginTop: spacing.xs },
  listingsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
  sectionLink: { fontSize: 13, fontWeight: '700', color: colors.emeraldDark },
  emptyCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.lg,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  emptyText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  primaryButton: { backgroundColor: colors.trustBlue, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 12 },
  primaryButtonText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  listingCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  listingImageWrap: { position: 'relative', height: 170, backgroundColor: colors.surfaceHigh },
  listingImage: { width: '100%', height: '100%' },
  listingImagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placeholderIcon: { fontSize: 40 },
  statusBadge: { position: 'absolute', right: spacing.sm, top: spacing.sm, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  listingBody: { padding: spacing.lg, gap: 2 },
  listingPrice: { fontSize: 18, fontWeight: '800', color: colors.text },
  listingTitle: { fontSize: 14, color: colors.textMuted },
  listingFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  listingMeta: { fontSize: 12, color: colors.textMuted, flex: 1 },
  listingActions: { flexDirection: 'row', gap: spacing.sm },
  actionButton: { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.md, backgroundColor: colors.surfaceLow },
  actionButtonText: { fontSize: 12, fontWeight: '700', color: colors.trustBlue },
  verifyBanner: {
    backgroundColor: '#fdf6e3',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#e9c349',
    padding: spacing.md,
    gap: 2,
  },
  verifyTitle: { fontSize: 14, fontWeight: '800', color: '#4e3d00' },
  verifyBody: { fontSize: 13, color: '#4e3d00', lineHeight: 19 },
  verifyEmail: { fontWeight: '700' },
  verifyAction: { marginTop: spacing.xs },
  verifyActionText: { fontSize: 13, fontWeight: '700', color: colors.trustBlue },
  upgradeCard: {
    backgroundColor: '#e5eeff',
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 4,
  },
  upgradeTitle: { fontSize: 16, fontWeight: '700', color: colors.trustBlue },
  upgradeBody: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  upgradeLink: { fontSize: 13, fontWeight: '700', color: colors.emeraldDark, marginTop: spacing.xs },
});
