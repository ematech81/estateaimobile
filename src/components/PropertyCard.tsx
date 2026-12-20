import { formatMoney } from '@/lib/format';
import { headlinePrice } from '@/lib/listingForm';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import type { PublicProperty } from '@/types/property';

// Port of web/src/components/property/PropertyCard.tsx — same information
// hierarchy: badges over the photo, price first, then title, location, specs,
// then the two actions. The web shows a swipeable ImageCarousel; this keeps a
// single cover photo with a "1 / N" counter so the card stays light in a
// scrolling list.
export function PropertyCard({
  listing,
  onDetails,
  onContact,
}: {
  listing: PublicProperty;
  onDetails: () => void;
  onContact: () => void;
}) {
  const [imageWidth, setImageWidth] = useState(0);
  const specs: string[] = [];
  if (listing.specifications.bedrooms != null) specs.push(`${listing.specifications.bedrooms} Beds`);
  if (listing.specifications.bathrooms != null) specs.push(`${listing.specifications.bathrooms} Baths`);
  if (listing.specifications.sizeSqm != null) specs.push(`${listing.specifications.sizeSqm} sqm`);

  const isIntl = listing.location.country !== 'Nigeria';
  const headline = headlinePrice(listing);

  return (
    <View style={styles.card}>
      <View style={styles.imageWrap} onLayout={(e) => setImageWidth(e.nativeEvent.layout.width)}>
        {listing.media.length > 0 ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {listing.media.map((uri) => (
              <Image key={uri} source={{ uri }} style={[styles.image, { width: imageWidth }]} resizeMode="cover" />
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.placeholderText}>No photos provided</Text>
          </View>
        )}

        <View style={styles.badgeColumn}>
          {listing.agentVerified && <Badge icon="✓" text="Verified Listing" tone="green" />}
          {listing.featured && <Badge icon="★" text="Featured Lister" tone="gold" />}
        </View>

        {isIntl && (
          <View style={styles.intlBadge}>
            <Text style={styles.intlText}>🌐 International</Text>
          </View>
        )}

        {listing.media.length > 1 && (
          <View style={styles.counter}>
            <Text style={styles.counterText}>1 / {listing.media.length}</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.price}>
          {formatMoney(headline.amount, listing.price.currency)}{' '}
          <Text style={styles.period}>{headline.suffix}</Text>
        </Text>

        <Text style={styles.title} numberOfLines={2}>
          {listing.title}
        </Text>

        <Text style={styles.location} numberOfLines={1}>
          📍 {listing.location.city}
          {listing.location.district ? `, ${listing.location.district}` : ''}
          {listing.location.state ? `, ${listing.location.state}` : ''}
        </Text>

        {specs.length > 0 && (
          <View style={styles.specs}>
            {specs.map((spec) => (
              <Text key={spec} style={styles.specItem}>
                {spec}
              </Text>
            ))}
          </View>
        )}

        <View style={styles.actions}>
          <Pressable
            onPress={onDetails}
            accessibilityRole="button"
            accessibilityLabel={`Details for ${listing.title}`}
            style={({ pressed }) => [styles.detailsButton, pressed && { opacity: 0.8 }]}
          >
            <Text style={styles.detailsText}>Details</Text>
          </Pressable>
          <Pressable
            onPress={onContact}
            accessibilityRole="button"
            accessibilityLabel={`Contact agent about ${listing.title}`}
            style={({ pressed }) => [styles.contactButton, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.contactText}>Contact Agent</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Badge({ icon, text, tone }: { icon: string; text: string; tone: 'green' | 'gold' }) {
  const palette = tone === 'green' ? { border: colors.emerald, color: colors.emeraldDark } : { border: '#cba72f', color: '#8a6d1f' };
  return (
    <View style={[styles.badge, { borderColor: palette.border }]}>
      <Text style={[styles.badgeIcon, { color: palette.color }]}>{icon}</Text>
      <Text style={styles.badgeText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  imageWrap: { position: 'relative' },
  image: { height: 190, backgroundColor: colors.surfaceHigh },
  imagePlaceholder: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  placeholderText: { color: colors.textMuted, fontSize: 13 },
  badgeColumn: { position: 'absolute', left: spacing.md, top: spacing.md, gap: 6, alignItems: 'flex-start' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeIcon: { fontSize: 11, fontWeight: '800' },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.trustBlue },
  intlBadge: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
    backgroundColor: 'rgba(238,242,246,0.95)',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  intlText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  counter: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    backgroundColor: 'rgba(11,28,48,0.7)',
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  counterText: { fontSize: 10, color: colors.white, fontWeight: '600' },
  body: { padding: spacing.lg, gap: 4 },
  price: { fontSize: 20, fontWeight: '800', color: colors.trustBlue },
  period: { fontSize: 12, fontWeight: '400', color: colors.textMuted },
  title: { fontSize: 14, fontWeight: '600', color: colors.text },
  location: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.sm },
  specs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  specItem: { fontSize: 12, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: 'auto' },
  detailsButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
  },
  detailsText: { fontSize: 13, fontWeight: '600', color: colors.text },
  contactButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.emeraldDark,
  },
  contactText: { fontSize: 13, fontWeight: '700', color: colors.white },
});
