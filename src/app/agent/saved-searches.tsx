import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, ApiClientError, type SavedSearch, type SavedSearchFilters } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Banner, Card } from '@/components/ui';
import { propertyTypeLabel } from '@/lib/format';
import { stateLabel } from '@/lib/states';
import { colors, spacing } from '@/theme';

function describe(f: SavedSearchFilters): string {
  const price =
    f.minPrice != null || f.maxPrice != null
      ? `₦${(f.minPrice ?? 0).toLocaleString()} – ${f.maxPrice != null ? `₦${f.maxPrice.toLocaleString()}` : 'any'}`
      : undefined;
  return [
    f.q ? `“${f.q}”` : undefined,
    f.propertyType ? propertyTypeLabel(f.propertyType) : undefined,
    f.city,
    f.state ? stateLabel(f.state) : undefined,
    price,
  ]
    .filter(Boolean)
    .join(' · ');
}

export default function SavedSearchesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { bottom } = useSafeAreaInsets();
  const [searches, setSearches] = useState<SavedSearch[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const signedIn = !!user;

  const fail = (err: unknown) => setError(err instanceof ApiClientError ? err.message : 'Something went wrong.');

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      api
        .getSavedSearches()
        .then((res) => setSearches(res.searches))
        .catch((err) => {
          setSearches([]);
          fail(err);
        });
    }, [signedIn]),
  );

  function run({ filters }: SavedSearch) {
    router.dismissTo({ pathname: '/(tabs)', params: { ...filters, run: String(Date.now()) } });
  }

  async function toggleAlerts(search: SavedSearch, alerts: boolean) {
    setError(null);
    try {
      const res = await api.setSavedSearchAlerts(search._id, alerts);
      setSearches((prev) => prev?.map((s) => (s._id === search._id ? res.search : s)) ?? prev);
    } catch (err) {
      fail(err);
    }
  }

  async function remove(search: SavedSearch) {
    setError(null);
    try {
      await api.deleteSavedSearch(search._id);
      setSearches((prev) => prev?.filter((s) => s._id !== search._id) ?? prev);
    } catch (err) {
      fail(err);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottom }]}>
      {user && !user.emailVerified ? <Banner tone="info" message="Verify your email to receive alerts." /> : null}
      {error ? <Banner message={error} /> : null}

      {searches === null ? (
        <ActivityIndicator color={colors.trustBlue} />
      ) : searches.length === 0 ? (
        <Text style={styles.empty}>No saved searches yet. Pick some filters on Search, then tap “Save Search”.</Text>
      ) : (
        searches.map((search) => (
          <Card key={search._id} style={{ gap: spacing.md }}>
            <Pressable onPress={() => run(search)} accessibilityRole="button">
              <Text style={styles.title}>{describe(search.filters)}</Text>
              <Text style={styles.link}>View results →</Text>
            </Pressable>
            <View style={styles.row}>
              <Text style={styles.label}>Email alerts</Text>
              <Switch
                value={search.alerts}
                onValueChange={(value) => void toggleAlerts(search, value)}
                trackColor={{ true: colors.emerald, false: colors.surfaceHigh }}
                thumbColor={colors.white}
              />
              <Pressable onPress={() => void remove(search)} accessibilityRole="button" hitSlop={10} style={styles.delete}>
                <Text style={styles.deleteText}>Delete</Text>
              </Pressable>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.md },
  empty: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text, textTransform: 'capitalize' },
  link: { fontSize: 13, fontWeight: '600', color: colors.emeraldDark, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { fontSize: 13, color: colors.textMuted },
  delete: { marginLeft: 'auto' },
  deleteText: { fontSize: 13, fontWeight: '700', color: colors.error },
});
