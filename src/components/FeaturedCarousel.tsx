import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { PropertyCard } from '@/components/PropertyCard';
import { api } from '@/lib/api';
import { colors, radius, spacing } from '@/theme';
import type { PublicProperty } from '@/types/property';

// Up to 10 listings from subscribers. Renders nothing when there are none.
export function FeaturedCarousel({ refreshKey }: { refreshKey: number }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [listings, setListings] = useState<PublicProperty[]>([]);

  useEffect(() => {
    api
      .searchListings({ featured: true, limit: 10 })
      // The filter keeps free listings out even against an older API.
      .then((res) => setListings(res.listings.filter((l) => l.featured)))
      .catch(() => {});
  }, [refreshKey]);

  if (listings.length === 0) return null;

  const cardWidth = Math.min(width * 0.78, 340);

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>★ Featured properties</Text>
          <Text style={styles.subtitle}>From our subscribed agents and owners</Text>
        </View>
        <Pressable onPress={() => router.push('/featured' as Href)} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.seeAll}>See all</Text>
        </Pressable>
      </View>
      <FlatList
        horizontal
        data={listings}
        keyExtractor={(item) => item._id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + spacing.md}
        decelerationRate="fast"
        ItemSeparatorComponent={() => <View style={{ width: spacing.md }} />}
        renderItem={({ item }) => (
          <View style={{ width: cardWidth }}>
            <PropertyCard
              listing={item}
              onDetails={() => router.push(`/property/${item._id}`)}
              onContact={() => router.push(`/property/${item._id}`)}
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#e5eeff', borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.lg, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 18, fontWeight: '700', color: colors.trustBlue },
  subtitle: { fontSize: 12, color: colors.textMuted },
  seeAll: { fontSize: 14, fontWeight: '700', color: colors.emeraldDark },
});
