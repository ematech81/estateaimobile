import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, View, Image } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { getVisitorId } from '@/lib/visitor';
import { Button, Banner } from '@/components/ui';
import { formatPrice, isInternational, listingTypeLabel, propertyTypeLabel, tagColors } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';
import type { PublicProperty } from '@/types/property';

type Contact = { name: string; email: string; phone?: string; businessName?: string };

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const [listing, setListing] = useState<PublicProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [contact, setContact] = useState<Contact | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { listing: fetched } = await api.getListing(String(id));
        if (cancelled) return;
        setListing(fetched);
        navigation.setOptions({ title: fetched.location.city });
        // Record a view — fire-and-forget. The API skips the owner's own views.
        void api.trackEvent(fetched._id, 'view', await getVisitorId());
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiClientError ? err.message : 'Could not load this property');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigation]);

  async function revealContact() {
    if (!listing) return;
    setContactError(null);
    setRevealing(true);
    try {
      const visitorId = await getVisitorId();
      void api.trackEvent(listing._id, 'contact_click', visitorId);
      const { contact: details } = await api.getListingContact(listing._id, visitorId);
      setContact(details);
    } catch (err) {
      setContactError(err instanceof ApiClientError ? err.message : 'Could not get the agent’s details');
    } finally {
      setRevealing(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator color={colors.trustBlue} />
      </View>
    );
  }

  if (error || !listing) {
    return (
      <View style={styles.centre}>
        <Text style={styles.errorText}>{error ?? 'Property not found'}</Text>
      </View>
    );
  }

  const intl = isInternational(listing.location.country);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {listing.media.length > 0 ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {listing.media.map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.hero} resizeMode="cover" />
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.hero, styles.heroPlaceholder]}>
          <Text style={styles.placeholderText}>No photos provided</Text>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.tagRow}>
          <Pill text={listingTypeLabel(listing.listingType)} bg={tagColors.local.bg} fg={tagColors.local.fg} />
          {intl && <Pill text="International" bg={tagColors.international.bg} fg={tagColors.international.fg} />}
          {listing.featured && <Pill text="Featured" bg={tagColors.featured.bg} fg={tagColors.featured.fg} />}
          {listing.agentVerified && <Pill text="Verified agent" bg={tagColors.verified.bg} fg={tagColors.verified.fg} />}
        </View>

        <Text style={styles.title}>{listing.title}</Text>
        <Text style={styles.location}>
          {[listing.location.address, listing.location.district, listing.location.city, listing.location.state, listing.location.country]
            .filter(Boolean)
            .join(', ')}
        </Text>
        <Text style={styles.price}>{formatPrice(listing.price.amount, listing.price.currency, listing.price.period)}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Details</Text>
        <View style={styles.facts}>
          <Fact label="Type" value={propertyTypeLabel(listing.propertyType)} />
          <Fact label="Bedrooms" value={listing.specifications.bedrooms ?? '—'} />
          <Fact label="Bathrooms" value={listing.specifications.bathrooms ?? '—'} />
          <Fact label="Size" value={listing.specifications.sizeSqm ? `${listing.specifications.sizeSqm} sqm` : '—'} />
        </View>
      </View>

      {listing.specifications.amenities.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Amenities</Text>
          <View style={styles.amenities}>
            {listing.specifications.amenities.map((a) => (
              <View key={a} style={styles.amenity}>
                <Text style={styles.amenityText}>{a}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Description</Text>
        <Text style={styles.description}>{listing.description}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contact the agent</Text>
        {contact ? (
          <View style={styles.contactCard}>
            <Text style={styles.contactName}>{contact.businessName || contact.name}</Text>
            {contact.businessName ? <Text style={styles.contactMeta}>{contact.name}</Text> : null}
            <Text style={styles.contactMeta}>{contact.email}</Text>
            {contact.phone ? (
              <Button
                label={`Call ${contact.phone}`}
                onPress={() => Linking.openURL(`tel:${contact.phone}`).catch(() => Alert.alert('Could not start a call'))}
                style={{ marginTop: spacing.sm }}
              />
            ) : null}
            <Button
              label="Email the agent"
              variant="secondary"
              onPress={() =>
                Linking.openURL(`mailto:${contact.email}?subject=${encodeURIComponent(`Enquiry: ${listing.title}`)}`).catch(
                  () => Alert.alert('Could not open your email app'),
                )
              }
              style={{ marginTop: spacing.sm }}
            />
          </View>
        ) : (
          <>
            <Text style={styles.disclaimer}>
              EstateAI is a platform, not the agent. We don&apos;t take payment for properties and we
              can&apos;t verify ownership — always inspect before paying anyone.
            </Text>
            {contactError ? <Banner message={contactError} /> : null}
            <Button
              label="Show agent details"
              onPress={revealContact}
              loading={revealing}
              style={{ marginTop: spacing.sm }}
            />
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Pill({ text, bg, fg }: { text: string; bg: string; fg: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color: fg }]}>{text}</Text>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { paddingBottom: spacing.xxl },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, padding: spacing.xl },
  errorText: { color: colors.error, fontSize: 15, textAlign: 'center' },
  hero: { width: 390, height: 260, backgroundColor: colors.surfaceHigh },
  heroPlaceholder: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  placeholderText: { color: colors.textMuted },
  section: {
    backgroundColor: colors.card,
    marginTop: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  pillText: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: 21, fontWeight: '800', color: colors.text },
  location: { fontSize: 14, color: colors.textMuted },
  price: { fontSize: 22, fontWeight: '800', color: colors.trustBlue },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  fact: { minWidth: 90, gap: 2 },
  factLabel: { fontSize: 11, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: '700' },
  factValue: { fontSize: 15, fontWeight: '600', color: colors.text, textTransform: 'capitalize' },
  amenities: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  amenity: { backgroundColor: colors.surfaceLow, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  amenityText: { fontSize: 12, color: colors.trustBlue, fontWeight: '600' },
  description: { fontSize: 15, lineHeight: 23, color: colors.text },
  disclaimer: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  contactCard: { gap: 2 },
  contactName: { fontSize: 16, fontWeight: '700', color: colors.text },
  contactMeta: { fontSize: 14, color: colors.textMuted },
});
