import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { PropertyCard } from '@/components/PropertyCard';
import { api, ApiClientError } from '@/lib/api';
import { colors, spacing } from '@/theme';
import type { PublicProperty } from '@/types/property';

// Every subscriber listing, loading more as the list is scrolled.
export default function FeaturedScreen() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const [listings, setListings] = useState<PublicProperty[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (nextPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.searchListings({ featured: true, page: nextPage, limit: 12 });
      const fresh = res.listings.filter((l) => l.featured);
      setListings((old) =>
        nextPage === 1 ? fresh : [...old, ...fresh.filter((l) => !old.some((o) => o._id === l._id))],
      );
      setPage(res.page);
      setTotalPages(res.totalPages);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load listings right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(1);
  }, [load]);

  return (
    <FlatList
      data={listings}
      keyExtractor={(item) => item._id}
      contentContainerStyle={[styles.list, { paddingBottom: spacing.xxl + bottom }]}
      ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void load(1)} tintColor={colors.trustBlue} />}
      onEndReached={() => {
        if (!loading && !error && page < totalPages) void load(page + 1);
      }}
      renderItem={({ item }) => (
        <PropertyCard
          listing={item}
          onDetails={() => router.push(`/property/${item._id}`)}
          onContact={() => router.push(`/property/${item._id}`)}
        />
      )}
      ListEmptyComponent={loading ? undefined : <Text style={styles.empty}>{error ?? 'No featured properties yet.'}</Text>}
      ListFooterComponent={
        loading ? <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.trustBlue} /> : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: spacing.xl },
});
