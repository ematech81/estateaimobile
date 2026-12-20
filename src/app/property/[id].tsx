import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { getVisitorId } from '@/lib/visitor';
import { Button, Banner } from '@/components/ui';
import { Icon, type IconName } from '@/components/Icon';
import { ReportListing } from '@/components/ReportListing';
import { formatMoney, listingTypeLabel } from '@/lib/format';
import { FEE_LABELS, feeKeys, headlinePrice } from '@/lib/listingForm';
import { colors, radius, spacing } from '@/theme';
import type { PublicProperty } from '@/types/property';

type Contact = { name: string; email: string; phone?: string; businessName?: string };
type Step = 'closed' | 'disclaimer' | 'details';

export default function PropertyDetailScreen() {
  const { bottom } = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const { isAuthenticated } = useAuth();
  // Set when this is the signed-in agent's own listing that is off the market.
  const [offMarket, setOffMarket] = useState(false);
  const [listing, setListing] = useState<PublicProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [contact, setContact] = useState<Contact | null>(null);
  const [step, setStep] = useState<Step>('closed');
  const [activePhoto, setActivePhoto] = useState(0);
  const [revealing, setRevealing] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      setOffMarket(false);
      try {
        let fetched: PublicProperty;
        try {
          fetched = (await api.getListing(String(id))).listing;
        } catch (err) {
          // The public endpoint hides sold/withdrawn listings, so look in the
          // agent's own listings before reporting "not found".
          if (!(err instanceof ApiClientError && err.status === 404 && isAuthenticated)) throw err;
          const own = (await api.getMyListings()).listings.find((l) => l._id === String(id));
          if (!own) throw err;
          if (cancelled) return;
          setListing({ ...own, agentVerified: false, featured: false, googleIndexable: false });
          setOffMarket(true);
          navigation.setOptions({ title: own.location.city });
          return;
        }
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
  }, [id, navigation, isAuthenticated]);

  // Same two steps as the website: a disclaimer first, and the agent's details
  // are only fetched once the visitor chooses to continue.
  async function openContact() {
    if (!listing) return;
    setContactError(null);
    setStep('disclaimer');
    void api.trackEvent(listing._id, 'contact_click', await getVisitorId());
  }

  async function handleContinue() {
    if (!listing) return;
    setContactError(null);
    if (contact) return setStep('details');
    setRevealing(true);
    try {
      const { contact: fetched } = await api.getListingContact(listing._id, await getVisitorId());
      setContact(fetched);
      // Don't reopen a popup the visitor closed while this was loading.
      setStep((current) => (current === 'closed' ? current : 'details'));
    } catch (err) {
      setContactError(err instanceof ApiClientError ? err.message : 'Could not load the agent’s details. Please try again.');
    } finally {
      setRevealing(false);
    }
  }

  function close() {
    setStep('closed');
    setContactError(null);
  }

  function open(url: string, failure: string) {
    Linking.openURL(url).catch(() => Alert.alert(failure));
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

  const { specifications: spec, location } = listing;
  const specs: { icon: IconName; value: string; label: string }[] = [];
  if (spec.bedrooms != null) specs.push({ icon: 'bed', value: String(spec.bedrooms), label: 'Bedrooms' });
  if (spec.bathrooms != null) specs.push({ icon: 'bath', value: String(spec.bathrooms), label: 'Bathrooms' });
  if (spec.sizeSqm != null) specs.push({ icon: 'area', value: String(spec.sizeSqm), label: 'Sqm' });

  const money = (amount: number) => formatMoney(amount, listing.price.currency);
  const headline = headlinePrice(listing);
  const fees = feeKeys(listing.listingType).filter((key) => listing.fees?.[key]);
  const periodLabel =
    headline.suffix === 'total package'
      ? 'Total package'
      : { yearly: 'per year', monthly: 'per month', nightly: 'per night', one_time: 'one-off price' }[listing.price.period];
  const priceLabel =
    listing.listingType !== 'rent' ? 'Price' : listing.price.period === 'yearly' ? 'Rent per annum' : 'Rent';
  // Only the owner can ever see a listing that isn't live.
  const own = offMarket ? (listing as PublicProperty & { rejectionReason?: string }) : null;

  return (
    <>
      <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: offMarket ? spacing.xxl + bottom : spacing.xl }}>
        {/* Gallery: swipe through the photos, edge to edge. */}
        <View style={[styles.hero, { height: width * 0.72 }]}>
          {listing.media.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setActivePhoto(Math.round(e.nativeEvent.contentOffset.x / width))}
            >
              {listing.media.map((uri, i) => (
                <Image
                  key={uri}
                  source={{ uri }}
                  accessibilityLabel={`Photo ${i + 1} of ${listing.media.length}`}
                  style={{ width, height: width * 0.72 }}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
          ) : (
            <Icon name="image" color={colors.textMuted} size={56} />
          )}
          {listing.media.length > 1 && (
            <View style={styles.counter}>
              <Text style={styles.counterText}>
                {activePhoto + 1} / {listing.media.length}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.sheet}>
          {own && (
            <View style={[styles.notice, own.status === 'rejected' && { backgroundColor: colors.errorBg }]}>
              <Text style={styles.noticeTitle}>
                {own.status === 'pending_review' ? 'In review' : own.status === 'rejected' ? 'Rejected' : 'Not visible to the public'}
              </Text>
              <Text style={styles.body}>
                {own.status === 'pending_review'
                  ? 'Only you can see this until it is approved, usually within 24 hours.'
                  : own.status === 'rejected'
                    ? own.rejectionReason
                    : 'This listing is off the market. Only you can see it.'}
              </Text>
            </View>
          )}

          <View style={styles.card}>
            <View style={styles.badges}>
              <Badge text={listingTypeLabel(listing.listingType)} color={colors.trustBlue} />
              {listing.agentVerified && <Badge icon="verified" text="Verified" color={colors.emeraldDark} />}
              {listing.featured && <Badge icon="star" text="Featured Lister" color="#8a6d1f" />}
            </View>
            <View>
              <Text style={styles.price}>{money(headline.amount)}</Text>
              <Text style={styles.period}>{periodLabel}</Text>
            </View>
            <Text style={styles.title}>{listing.title}</Text>
            <View style={styles.locationRow}>
              <Icon name="location" color={colors.emeraldDark} size={18} />
              <Text style={styles.location}>
                {[location.address, location.district, location.city, location.state].filter(Boolean).join(', ')}
              </Text>
            </View>
          </View>

          {specs.length > 0 && (
            <View style={styles.specs}>
              {specs.map((item) => (
                <View key={item.label} style={styles.spec}>
                  <Icon name={item.icon} color={colors.emeraldDark} size={24} />
                  <Text style={styles.specValue}>{item.value}</Text>
                  <Text style={styles.specLabel}>{item.label}</Text>
                </View>
              ))}
            </View>
          )}

          {fees.length > 0 && (
            <View style={styles.card}>
              <SectionTitle text="Cost breakdown" />
              <FeeRow label={priceLabel} value={money(listing.price.amount)} />
              {fees.map((key) => (
                <FeeRow key={key} label={FEE_LABELS[key]} value={money(listing.fees?.[key] ?? 0)} />
              ))}
              <View style={styles.feeTotal}>
                <Text style={styles.feeTotalLabel}>Total package</Text>
                <Text style={styles.feeTotalValue}>{money(headline.amount)}</Text>
              </View>
            </View>
          )}

          <View style={styles.card}>
            <SectionTitle text="Description" />
            <Text style={styles.body}>{listing.description}</Text>
          </View>

          {spec.amenities.length > 0 && (
            <View style={styles.card}>
              <SectionTitle text="Amenities" />
              <View style={styles.amenities}>
                {spec.amenities.map((a) => (
                  <View key={a} style={styles.amenity}>
                    <Icon name="check" color={colors.emeraldDark} size={16} />
                    <Text style={styles.amenityText}>{a}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {!offMarket && <ReportListing listingId={listing._id} />}
        </View>
      </ScrollView>

      {/* Price and contact stay in reach however far down the page you are. */}
      {!offMarket && (
        <View style={[styles.bar, { paddingBottom: spacing.md + bottom }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.barPrice} numberOfLines={1} adjustsFontSizeToFit>
              {money(headline.amount)}
            </Text>
            <Text style={styles.barLabel}>{periodLabel}</Text>
          </View>
          <Button label="Contact the Agent" onPress={openContact} />
        </View>
      )}

      <Modal visible={step !== 'closed'} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
        <View style={styles.modalWrap}>
          <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close" />
          <View style={styles.dialog}>
            <ScrollView contentContainerStyle={styles.dialogContent}>
              {step === 'details' && contact ? (
                <>
                  <Text style={styles.dialogTitle}>Agent details</Text>
                  <Text style={styles.body}>Mention this property when you get in touch.</Text>
                  <ContactRow icon="account" label="Name" value={contact.name} />
                  {contact.businessName ? <ContactRow icon="business" label="Business" value={contact.businessName} /> : null}
                  {contact.phone ? (
                    <ContactRow
                      icon="call"
                      label="Phone"
                      value={contact.phone}
                      onPress={() => open(`tel:${contact.phone}`, 'Could not start a call')}
                    />
                  ) : null}
                  <ContactRow
                    icon="mail"
                    label="Email"
                    value={contact.email}
                    onPress={() =>
                      open(
                        `mailto:${contact.email}?subject=${encodeURIComponent(`Enquiry: ${listing.title}`)}`,
                        'Could not open your email app',
                      )
                    }
                  />
                  <Button label="Done" onPress={close} />
                </>
              ) : (
                <>
                  <View style={styles.dialogHead}>
                    <Icon name="info" color="#8a6d1f" size={28} />
                    <Text style={styles.dialogTitle}>Before you continue</Text>
                  </View>
                  <Text style={styles.body}>
                    EstateAI is a platform that connects property owners and agents with prospective buyers and tenants.
                    We are not a party to any agreement, payment or transaction between you and the agent.
                  </Text>
                  <Text style={styles.body}>
                    EstateAI is not responsible for the accuracy of listings or for anything that happens between you and
                    the agent, including payments, viewings and contracts. Please verify the property and the agent’s
                    identity yourself, and avoid paying any money before inspecting the property.
                  </Text>
                  {contactError ? <Banner message={contactError} /> : null}
                  <View style={styles.dialogActions}>
                    <Button label="Cancel" variant="secondary" onPress={close} style={{ flex: 1 }} />
                    <Button label="Continue" onPress={handleContinue} loading={revealing} style={{ flex: 1 }} />
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function Badge({ icon, text, color }: { icon?: IconName; text: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      {icon ? <Icon name={icon} color={color} size={14} /> : null}
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

function FeeRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.feeRow}>
      <Text style={styles.body}>{label}</Text>
      <Text style={styles.feeValue}>{value}</Text>
    </View>
  );
}

function SectionTitle({ text }: { text: string }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={styles.sectionBar} />
      <Text style={styles.heading}>{text}</Text>
    </View>
  );
}

function ContactRow({ icon, label, value, onPress }: { icon: IconName; label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'link' : 'text'} style={styles.contactRow}>
      <Icon name={icon} color={colors.textMuted} size={22} />
      <View style={{ flex: 1 }}>
        <Text style={styles.contactLabel}>{label}</Text>
        <Text style={[styles.contactValue, onPress && styles.contactLink]}>{value}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  counter: { position: 'absolute', right: spacing.lg, bottom: spacing.xxl, backgroundColor: 'rgba(11,28,48,0.75)', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  counterText: { fontSize: 12, fontWeight: '700', color: colors.white },
  sheet: { marginTop: -spacing.xl, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.surface, padding: spacing.lg, gap: spacing.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.md },
  notice: { backgroundColor: '#fdf6e3', borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  noticeTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  price: { fontSize: 32, fontWeight: '800', color: colors.trustBlue, letterSpacing: -0.5 },
  period: { fontSize: 13, fontWeight: '600', color: colors.emeraldDark },
  title: { fontSize: 19, fontWeight: '700', lineHeight: 26, color: colors.text },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  location: { flex: 1, fontSize: 14, color: colors.textMuted },
  specs: { flexDirection: 'row', gap: spacing.md },
  spec: { flex: 1, alignItems: 'center', gap: 2, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingVertical: spacing.md },
  specValue: { fontSize: 20, fontWeight: '800', color: colors.trustBlue },
  specLabel: { fontSize: 12, color: colors.textMuted },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionBar: { width: 4, height: 18, borderRadius: 2, backgroundColor: colors.emeraldDark },
  heading: { fontSize: 17, fontWeight: '800', color: colors.trustBlue },
  body: { fontSize: 14, lineHeight: 23, color: colors.textMuted },
  feeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, borderBottomWidth: 1, borderColor: colors.border, paddingBottom: spacing.sm },
  feeValue: { fontSize: 14, fontWeight: '700', color: colors.text, lineHeight: 23 },
  feeTotal: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, backgroundColor: colors.trustBlue, borderRadius: radius.md, padding: spacing.lg },
  feeTotalLabel: { fontSize: 15, fontWeight: '700', color: colors.white },
  feeTotalValue: { fontSize: 20, fontWeight: '800', color: '#6ffbbe' },
  amenities: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  amenity: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceLow, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  amenityText: { fontSize: 13, fontWeight: '600', color: colors.trustBlue },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border },
  barPrice: { fontSize: 20, fontWeight: '800', color: colors.trustBlue },
  barLabel: { fontSize: 12, color: colors.textMuted },
  screen: { flex: 1, backgroundColor: colors.surface },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, padding: spacing.xl },
  errorText: { color: colors.error, fontSize: 15, textAlign: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: colors.card },
  badgeText: { fontSize: 12, fontWeight: '700' },
  modalWrap: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  dialog: { maxHeight: '85%', backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden' },
  dialogContent: { padding: spacing.xl, gap: spacing.md },
  dialogHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dialogTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
  dialogActions: { flexDirection: 'row', gap: spacing.sm },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  contactLabel: { fontSize: 12, color: colors.textMuted },
  contactValue: { fontSize: 15, color: colors.text },
  contactLink: { textDecorationLine: 'underline' },
});
