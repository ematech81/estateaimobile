import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { Banner, Button } from '@/components/ui';
import { FormFields, feesToForm, toCreateInput, validate, type FormState } from '@/components/ListingForm';
import { REVIEW_NOTICE } from '@/lib/listingForm';
import { uploadPhotos } from '@/lib/upload';
import { colors, spacing } from '@/theme';
import type { Property } from '@/types/property';

function toForm(p: Property): FormState {
  const text = (value?: number) => value?.toString() ?? '';
  return {
    title: p.title,
    description: p.description,
    listingType: p.listingType,
    propertyType: p.propertyType,
    priceAmount: text(p.price.amount),
    pricePeriod: p.price.period,
    ...feesToForm(p.fees),
    state: p.location.state ?? '',
    city: p.location.city,
    district: p.location.district ?? '',
    address: p.location.address ?? '',
    bedrooms: text(p.specifications.bedrooms),
    bathrooms: text(p.specifications.bathrooms),
    sizeSqm: text(p.specifications.sizeSqm),
    amenities: p.specifications.amenities.join(', '),
    photos: p.media,
  };
}

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { isAuthenticated } = useAuth();
  const { bottom } = useSafeAreaInsets();
  const [listing, setListing] = useState<Property | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    api
      .getMyListings()
      .then(({ listings }) => {
        if (cancelled) return;
        const own = listings.find((l) => l._id === String(id));
        if (!own) return setError('This listing is not yours, or no longer exists.');
        setListing(own);
        setForm(toForm(own));
      })
      .catch((err) => !cancelled && setError(err instanceof ApiClientError ? err.message : 'Could not load this listing.'));
    return () => {
      cancelled = true;
    };
  }, [id, isAuthenticated]);

  // Problems open as a pop-up too: a message at the top of a long form can sit out of sight.
  function showProblem(message: string) {
    setError(message);
    Alert.alert('Please check your listing', message);
  }

  async function handleSave() {
    if (!form || !listing) return;
    const problem = validate(form);
    if (problem) return showProblem(problem);
    setError(null);
    setSaving(true);
    try {
      const photos = await uploadPhotos(
        form.photos,
        (current, total) => setProgress(`Uploading photo ${current} of ${total}…`),
        (local, url) => setForm((prev) => prev && { ...prev, photos: prev.photos.map((p) => (p === local ? url : p)) }),
      );
      setProgress(null);
      const input = toCreateInput({ ...form, photos });
      // Country, currency and map position keep their original values.
      const { listing: saved } = await api.updateListing(listing._id, {
        ...input,
        price: { ...input.price, currency: listing.price.currency },
        location: { ...listing.location, ...input.location, country: listing.location.country },
      });
      // The API leaves a rejected listing rejected when nothing was changed.
      if (saved.status === 'rejected') {
        showProblem('Nothing has changed, so it was not sent. Fix the problem above, then send it again.');
        return;
      }
      toast.show(saved.status === 'pending_review' ? 'Saved and sent for review' : 'Listing updated', 'success');
      router.back();
    } catch (err) {
      showProblem(err instanceof ApiClientError ? err.message : 'Could not save your changes.');
    } finally {
      setProgress(null);
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottom }]} keyboardShouldPersistTaps="handled">
        {error ? <Banner message={error} /> : null}
        {form ? (
          <>
            {listing?.status === 'rejected' ? <Banner message={`Rejected: ${listing.rejectionReason}`} /> : null}
            <Banner tone="info" message={`If you change anything, the listing is hidden until it is approved again. ${REVIEW_NOTICE}`} />
            <FormFields form={form} update={(key, value) => setForm((prev) => prev && { ...prev, [key]: value })} />
            {progress ? <Text style={styles.hint}>{progress}</Text> : null}
            {error ? <Banner message={error} /> : null}
            <Button label={listing?.status === 'inactive' ? 'Save changes' : 'Send for Review'} onPress={handleSave} loading={saving} />
          </>
        ) : !error ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.trustBlue} />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg },
  loading: { paddingVertical: spacing.xxl },
  hint: { fontSize: 12, color: colors.textMuted },
});
