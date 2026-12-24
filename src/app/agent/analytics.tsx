import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, ApiClientError, type MyAnalytics } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { MetricCard, SectionCard, SkeletonCard } from '@/components/MetricCard';
import { ListingsOverTimeChart } from '@/components/charts/ListingsOverTimeChart';
import { Banner } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { PropertyStatus } from '@/types/property';

// Port of web/src/app/agent/analytics/page.tsx as its own pushed screen —
// the Stats tab shows the same charts inline, but account/dashboard links
// land here for the focused listing-inventory view.
const LISTING_STATUS_META: Record<PropertyStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', color: '#76777d' },
  pending_review: { label: 'Pending review', color: '#cba72f' },
  rejected: { label: 'Rejected', color: '#ba1a1a' },
  active: { label: 'Active', color: colors.emerald },
  inactive: { label: 'Unavailable (sold / rented / withdrawn)', color: colors.error },
};
const LISTING_STATUS_ORDER: PropertyStatus[] = ['draft', 'pending_review', 'active', 'rejected', 'inactive'];

export default function AnalyticsScreen() {
  const { bottom } = useSafeAreaInsets();
  const { user, isBootstrapping } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<MyAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isBootstrapping || !user) return;
    let cancelled = false;
    api
      .getMyAnalytics()
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(err instanceof ApiClientError ? err.message : 'Could not load your analytics.'));
    return () => {
      cancelled = true;
    };
  }, [isBootstrapping, user]);

  const totalListings = data ? Object.values(data.listingsByStatus).reduce((a, b) => a + b, 0) : null;
  const activeListings = data ? data.listingsByStatus.active ?? 0 : null;
  const statusTotal = data ? LISTING_STATUS_ORDER.reduce((sum, s) => sum + (data.listingsByStatus[s] ?? 0), 0) : 0;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottom }]}>
      <Text style={styles.subtitle}>A real-time snapshot of your listings — nothing here is estimated.</Text>

      {error ? <Banner tone="info" message={error} /> : null}

      {!data && !error ? (
        <>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={4} />
        </>
      ) : data ? (
        <>
          <View style={styles.metricRow}>
            <MetricCard icon="🏘️" label="Total Listings" value={totalListings} />
            <MetricCard icon="🟢" label="Active Listings" value={activeListings} />
          </View>

          <SectionCard title="Listings by status">
            {statusTotal === 0 ? (
              <Text style={styles.emptyText}>Nothing here yet.</Text>
            ) : (
              <View style={{ gap: spacing.md }}>
                {LISTING_STATUS_ORDER.map((status) => {
                  const count = data.listingsByStatus[status] ?? 0;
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
            {data.limited ? (
              <Text style={styles.emptyText}>
                The month-by-month history is available on Basic and Premium.{' '}
                <Text style={{ fontWeight: '800', color: colors.emeraldDark }} onPress={() => router.push('/agent/upgrade')}>
                  Upgrade to see it
                </Text>
                .
              </Text>
            ) : (
              <ListingsOverTimeChart data={data.listingsByMonth} />
            )}
          </SectionCard>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  subtitle: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  metricRow: { flexDirection: 'row', gap: spacing.md },
  emptyText: { fontSize: 14, color: colors.textMuted },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusLabel: { flex: 1, fontSize: 13, color: colors.text },
  statusPct: { fontSize: 12, color: colors.textMuted, width: 42, textAlign: 'right' },
  statusCount: { fontSize: 13, fontWeight: '800', color: colors.text, width: 28, textAlign: 'right' },
});
