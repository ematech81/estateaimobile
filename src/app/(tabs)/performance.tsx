import { useCallback, useState } from 'react';
import { useListingGate } from '@/context/ListingGateContext';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { api, ApiClientError, type MyAnalytics, type PerformanceReport } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { MetricCard, SectionCard, Skeleton, SkeletonCard } from '@/components/MetricCard';
import { ViewsOverTimeChart } from '@/components/charts/ViewsOverTimeChart';
import { ListingsOverTimeChart } from '@/components/charts/ListingsOverTimeChart';
import { Banner } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { PropertyStatus } from '@/types/property';

// Combines web's two agent screens — /agent/performance (visitor activity)
// and /agent/analytics (listing inventory) — into one "Stats" tab. On a
// phone a single scrollable report beats two near-empty pages, and the
// content, wording and counting explanations are ported unchanged.
const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];

const LISTING_STATUS_META: Record<PropertyStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', color: '#76777d' },
  pending_review: { label: 'Pending review', color: '#cba72f' },
  rejected: { label: 'Rejected', color: '#ba1a1a' },
  active: { label: 'Active', color: colors.emerald },
  inactive: { label: 'Unavailable (sold / rented / withdrawn)', color: colors.error },
};
const LISTING_STATUS_ORDER: PropertyStatus[] = ['draft', 'pending_review', 'active', 'rejected', 'inactive'];

export default function StatsScreen() {
  const router = useRouter();
  const { startListing } = useListingGate();
  const { user, isBootstrapping } = useAuth();
  const [days, setDays] = useState<Range>(30);
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [analytics, setAnalytics] = useState<MyAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (range: Range) => {
      setError(null);
      setLoading(true);
      try {
        const [perf, stats] = await Promise.all([api.getMyPerformance(range), api.getMyAnalytics()]);
        setReport(perf);
        setAnalytics(stats);
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Could not load your performance stats.');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      if (!isBootstrapping && user) void load(days);
      // days is handled by selectRange below, to avoid a double fetch.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isBootstrapping, user, load]),
  );

  function selectRange(range: Range) {
    setDays(range);
    void load(range);
  }

  if (!isBootstrapping && !user) {
    return (
      <View style={styles.centre}>
        <Text style={styles.centreText}>Sign in to see your stats.</Text>
      </View>
    );
  }

  const contactRate =
    report && report.totals.views > 0 ? Math.round((report.totals.contactReveals / report.totals.views) * 100) : null;

  const totalListings = analytics ? Object.values(analytics.listingsByStatus).reduce((a, b) => a + b, 0) : null;
  const activeListings = analytics ? analytics.listingsByStatus.active ?? 0 : null;

  const statusTotal = analytics ? LISTING_STATUS_ORDER.reduce((sum, s) => sum + (analytics.listingsByStatus[s] ?? 0), 0) : 0;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={{ gap: 2 }}>
        <Text style={styles.title}>Performance</Text>
        <Text style={styles.subtitle}>
          How visitors are engaging with your listings. Visitors don&apos;t need an account, so these are
          anonymous counts.
        </Text>
      </View>

      <View style={styles.rangeRow}>
        {RANGES.map((r) => {
          // Free accounts only see the last 7 days.
          const locked = !!report?.limited && r !== 7;
          const active = report?.limited ? r === 7 : days === r;
          return (
            <Text
              key={r}
              onPress={locked ? () => router.push('/agent/upgrade') : () => selectRange(r)}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: locked }}
              style={[styles.rangeButton, active && styles.rangeButtonActive, locked && styles.rangeButtonLocked]}
            >
              {locked ? '🔒 ' : ''}
              {r} days
            </Text>
          );
        })}
      </View>

      {error ? <Banner tone="info" message={error} /> : null}

      {loading && !report ? (
        <>
          <View style={styles.metricGrid}>
            <Skeleton height={96} width="48%" />
            <Skeleton height={96} width="48%" />
          </View>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </>
      ) : report ? (
        <>
          {report.limited ? (
            <View style={styles.limitedNotice}>
              <Text style={styles.limitedText}>
                You&apos;re on the Free plan, so you see totals for the last 7 days. Upgrade to see 30 and 90 days and
                a breakdown for each listing.
              </Text>
              <Text style={styles.limitedLink} onPress={() => router.push('/agent/upgrade')}>
                Upgrade
              </Text>
            </View>
          ) : null}
          <View style={styles.metricGrid}>
            <MetricCard icon="👁️" label="Views" value={report.totals.views} />
            <MetricCard icon="👥" label="Unique visitors" value={report.totals.uniqueVisitors} />
            <MetricCard icon="👆" label="Contact clicks" value={report.totals.contactClicks} />
            <MetricCard icon="📞" label="Contact details viewed" value={report.totals.contactReveals} />
          </View>

          {contactRate != null && (
            <Text style={styles.insight}>
              In the last {report.days} days, <Text style={styles.insightStrong}>{contactRate}%</Text> of views ended
              with a visitor viewing your contact details.
            </Text>
          )}

          <SectionCard title="Views over time" subtitle={`Per day, last ${report.days} days.`}>
            <ViewsOverTimeChart data={report.daily} />
          </SectionCard>

          <SectionCard title="By listing">
            {report.limited ? (
              <Text style={styles.emptyText}>
                The breakdown for each listing is available on Basic and Premium.{' '}
                <Text style={styles.link} onPress={() => router.push('/agent/upgrade')}>
                  Upgrade to see it
                </Text>
                .
              </Text>
            ) : report.listings.length === 0 ? (
              <Text style={styles.emptyText}>
                You have no listings yet.{' '}
                <Text style={styles.link} onPress={() => void startListing()}>
                  Add your first listing
                </Text>{' '}
                and its numbers will show up here.
              </Text>
            ) : (
              <View style={{ gap: spacing.md }}>
                {report.listings.map((l) => {
                  const reason =
                    l.status === 'inactive'
                      ? ` · ${l.unavailableReason === 'sold' || l.unavailableReason === 'rented' || l.unavailableReason === 'removed' ? l.unavailableReason : 'unavailable'}`
                      : l.status !== 'active'
                        ? ` · ${l.status.replace('_', ' ')}`
                        : '';
                  return (
                    <View key={l.id} style={styles.listingStat}>
                      <Text
                        style={styles.listingStatTitle}
                        numberOfLines={2}
                        onPress={() => router.push(`/property/${l.id}`)}
                      >
                        {l.title}
                      </Text>
                      <Text style={styles.listingStatCity}>
                        {l.city}
                        {reason}
                      </Text>
                      <View style={styles.statChips}>
                        <StatChip label="Views" value={l.views} strong />
                        <StatChip label="Visitors" value={l.uniqueVisitors} />
                        <StatChip label="Clicks" value={l.contactClicks} />
                        <StatChip label="Details" value={l.contactReveals} />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </SectionCard>

          <SectionCard title="How these are counted">
            <Text style={styles.explain}>
              <Text style={styles.explainStrong}>View</Text> — someone opened your listing&apos;s details page,
              whether from the &ldquo;Details&rdquo; button, the &ldquo;Contact the Agent&rdquo; button, or a shared
              link.
            </Text>
            <Text style={styles.explain}>
              <Text style={styles.explainStrong}>Contact click</Text> — they clicked &ldquo;Contact the Agent&rdquo;
              on the details page.
            </Text>
            <Text style={styles.explain}>
              <Text style={styles.explainStrong}>Details viewed</Text> — they accepted the notice and were shown
              your name, phone and email.
            </Text>
            <Text style={styles.explain}>
              Repeat actions by the same visitor within 30 minutes count once, and your own visits to your
              listings are not counted.
            </Text>
          </SectionCard>
        </>
      ) : null}

      {/* Analytics half — listing inventory. */}
      <View style={styles.divider} />

      <View style={{ gap: 2 }}>
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.subtitle}>A real-time snapshot of your listings — nothing here is estimated.</Text>
      </View>

      {analytics ? (
        <>
          <View style={styles.metricGrid}>
            <MetricCard icon="🏘️" label="Total Listings" value={totalListings} />
            <MetricCard icon="🟢" label="Active Listings" value={activeListings} />
          </View>

          <SectionCard title="Listings by status">
            {statusTotal === 0 ? (
              <Text style={styles.emptyText}>Nothing here yet.</Text>
            ) : (
              <View style={{ gap: spacing.md }}>
                {LISTING_STATUS_ORDER.map((status) => {
                  const count = analytics.listingsByStatus[status] ?? 0;
                  const pct = statusTotal > 0 ? Math.round((count / statusTotal) * 100) : 0;
                  return (
                    <View key={status} style={styles.statusRow}>
                      <View style={[styles.statusDot, { backgroundColor: LISTING_STATUS_META[status].color }]} />
                      <Text style={styles.statusLabel} numberOfLines={2}>
                        {LISTING_STATUS_META[status].label}
                      </Text>
                      <Text style={styles.statusPct}>{pct}%</Text>
                      <Text style={styles.statusCount}>{count}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </SectionCard>

          <SectionCard title="Listings created over time" subtitle="By month, since your first listing.">
            {analytics.limited ? (
              <Text style={styles.emptyText}>
                The month-by-month history is available on Basic and Premium.{' '}
                <Text style={styles.link} onPress={() => router.push('/agent/upgrade')}>
                  Upgrade to see it
                </Text>
                .
              </Text>
            ) : (
              <ListingsOverTimeChart data={analytics.listingsByMonth} />
            )}
          </SectionCard>
        </>
      ) : loading ? (
        <SkeletonCard lines={3} />
      ) : null}
    </ScrollView>
  );
}

function StatChip({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <View style={styles.statChip}>
      <Text style={[styles.statChipValue, strong && styles.statChipValueStrong]}>{value}</Text>
      <Text style={styles.statChipLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: colors.surface },
  centreText: { fontSize: 15, color: colors.textMuted },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  subtitle: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  rangeRow: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
    alignSelf: 'flex-start',
  },
  rangeButton: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  rangeButtonActive: { backgroundColor: colors.trustBlue, color: colors.white },
  rangeButtonLocked: { opacity: 0.55 },
  limitedNotice: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: "#fbf3d6",
    borderWidth: 1,
    borderColor: colors.gold,
  },
  limitedText: { fontSize: 14, lineHeight: 20, color: colors.text },
  limitedLink: { fontSize: 14, fontWeight: "800", color: colors.emeraldDark },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  insight: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  insightStrong: { fontWeight: '800', color: colors.text },
  emptyText: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  link: { textDecorationLine: 'underline', color: colors.trustBlue, fontWeight: '600' },
  listingStat: { gap: 2, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.md },
  listingStatTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  listingStatCity: { fontSize: 12, color: colors.textMuted, textTransform: 'capitalize' },
  statChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  statChip: {
    minWidth: 66,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceLow,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignItems: 'center',
  },
  statChipValue: { fontSize: 15, fontWeight: '700', color: colors.text },
  statChipValueStrong: { color: colors.trustBlue, fontWeight: '800' },
  statChipLabel: { fontSize: 10, color: colors.textMuted },
  explain: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  explainStrong: { fontWeight: '700', color: colors.text },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusLabel: { flex: 1, fontSize: 13, color: colors.text },
  statusPct: { fontSize: 12, color: colors.textMuted, width: 42, textAlign: 'right' },
  statusCount: { fontSize: 13, fontWeight: '800', color: colors.text, width: 28, textAlign: 'right' },
});
