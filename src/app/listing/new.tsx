import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Banner, Button, Field } from '@/components/ui';
import { PROPERTY_TYPES, LISTING_TYPES, PRICE_PERIODS } from '@/lib/listingForm';
import { propertyTypeLabel, listingTypeLabel } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';
import type { CreateListingInput, ListingDraft, ListingType, PricePeriod, PropertyType } from '@/types/property';

type Mode = 'ai' | 'manual';
type Step = 'input' | 'review';

interface FormState {
  title: string;
  description: string;
  listingType: ListingType | '';
  propertyType: PropertyType | '';
  priceAmount: string;
  pricePeriod: PricePeriod | '';
  state: string;
  city: string;
  district: string;
  address: string;
  bedrooms: string;
  bathrooms: string;
  sizeSqm: string;
  amenities: string;
}

// Local-only for now: International listing creation is gated behind the
// "Coming soon" tab, so country/currency are fixed rather than collected.
const COUNTRY = 'Nigeria';
const CURRENCY = 'NGN';

const blankForm: FormState = {
  title: '',
  description: '',
  listingType: '',
  propertyType: '',
  priceAmount: '',
  pricePeriod: '',
  state: '',
  city: '',
  district: '',
  address: '',
  bedrooms: '',
  bathrooms: '',
  sizeSqm: '',
  amenities: '',
};

function draftToForm(draft: ListingDraft): FormState {
  return {
    title: draft.title ?? '',
    description: draft.description ?? '',
    listingType: draft.listingType ?? '',
    propertyType: draft.propertyType ?? '',
    priceAmount: draft.price.amount?.toString() ?? '',
    pricePeriod: draft.price.period ?? '',
    state: draft.location.state ?? '',
    city: draft.location.city ?? '',
    district: draft.location.district ?? '',
    address: draft.location.address ?? '',
    bedrooms: draft.specifications.bedrooms?.toString() ?? '',
    bathrooms: draft.specifications.bathrooms?.toString() ?? '',
    sizeSqm: draft.specifications.sizeSqm?.toString() ?? '',
    amenities: draft.specifications.amenities.join(', '),
  };
}

function validate(form: FormState): string | null {
  if (!form.title.trim()) return 'Title is required.';
  if (!form.description.trim()) return 'Description is required.';
  if (!form.listingType) return 'Please select a listing type.';
  if (!form.propertyType) return 'Please select a property type.';
  if (!form.priceAmount || Number(form.priceAmount) <= 0) return 'Please enter a valid price.';
  if (!form.pricePeriod) return 'Please select a price period.';
  if (!form.city.trim()) return 'City is required.';
  return null;
}

function toCreateInput(form: FormState): CreateListingInput {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    listingType: form.listingType as ListingType,
    propertyType: form.propertyType as PropertyType,
    price: { amount: Number(form.priceAmount), currency: CURRENCY, period: form.pricePeriod as PricePeriod },
    location: {
      country: COUNTRY,
      state: form.state.trim() || undefined,
      city: form.city.trim(),
      district: form.district.trim() || undefined,
      address: form.address.trim() || undefined,
    },
    specifications: {
      bedrooms: form.bedrooms ? Number(form.bedrooms) : undefined,
      bathrooms: form.bathrooms ? Number(form.bathrooms) : undefined,
      sizeSqm: form.sizeSqm ? Number(form.sizeSqm) : undefined,
      amenities: form.amenities.split(',').map((a) => a.trim()).filter(Boolean),
    },
    // Photos are added from the web dashboard for now — the mobile uploader
    // (expo-image-picker + Cloudinary) is the next milestone.
    media: [],
  };
}

export default function NewListingScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>('ai');
  const [step, setStep] = useState<Step>('input');
  const [rawText, setRawText] = useState('');
  const [form, setForm] = useState<FormState>(blankForm);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function selectMode(next: Mode) {
    setMode(next);
    setError(null);
    setStep('input');
    setForm(next === 'manual' ? blankForm : blankForm);
  }

  async function handleGenerate() {
    setError(null);
    setGenerating(true);
    try {
      const { draft } = await api.generateListingDraft(rawText);
      setForm(draftToForm(draft));
      setStep('review');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not generate a draft');
    } finally {
      setGenerating(false);
    }
  }

  function goToReview() {
    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep('review');
  }

  async function handlePublish() {
    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await api.createListing(toCreateInput(form));
      // Back to the dashboard tab, where the new listing now appears.
      router.replace('/(tabs)/dashboard');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not publish this listing');
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <View style={styles.centre}>
        <Text style={styles.centreText}>Sign in to list a property.</Text>
        <Button label="Sign in" onPress={() => router.push('/(auth)/login')} />
      </View>
    );
  }

  const reviewing = step === 'review';

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.stepper}>
          <StepDot index={1} label={mode === 'ai' ? 'Input' : 'Details'} active={!reviewing} done={reviewing} />
          <View style={styles.stepLine} />
          <StepDot index={2} label="Review" active={reviewing} done={false} />
        </View>

        {/* International is deliberately gated — no data source and no
            onboarding for non-Nigerian agents yet. */}
        <View style={styles.regionRow}>
          <View style={[styles.region, styles.regionActive]}>
            <Text style={styles.regionTextActive}>🇳🇬 Local agent</Text>
          </View>
          <View style={[styles.region, styles.regionDisabled]} accessible accessibilityState={{ disabled: true }}>
            <Text style={styles.regionTextDisabled}>🌍 International</Text>
            <View style={styles.soonBadge}>
              <Text style={styles.soonText}>Soon</Text>
            </View>
          </View>
        </View>
        <Text style={styles.regionHint}>Listings outside Nigeria are coming soon. For now, list Nigerian properties.</Text>

        {error ? <Banner message={error} /> : null}

        {!reviewing && (
          <>
            <View style={styles.modeRow}>
              <ModeButton label="✨ AI-assisted" active={mode === 'ai'} onPress={() => selectMode('ai')} />
              <ModeButton label="📝 Manual entry" active={mode === 'manual'} onPress={() => selectMode('manual')} />
            </View>

            {mode === 'ai' ? (
              <View style={styles.aiBox}>
                <Text style={styles.aiTitle}>Describe the property in your own words</Text>
                <TextInput
                  value={rawText}
                  onChangeText={setRawText}
                  multiline
                  textAlignVertical="top"
                  placeholder={'e.g. "Newly built 3 bedroom duplex at Lekki Phase 1, ₦8 million per year. BQ, pool, parking, 24/7 security and prepaid meter."'}
                  placeholderTextColor="#8b8d95"
                  style={styles.textarea}
                />
                <Text style={styles.aiHint}>The AI only fills in what you actually write — nothing is invented.</Text>
                <Button label="Generate listing" onPress={handleGenerate} loading={generating} disabled={rawText.trim().length < 10} />
              </View>
            ) : (
              <>
                <FormFields form={form} update={update} />
                <Button label="Continue to review" onPress={goToReview} />
              </>
            )}
          </>
        )}

        {reviewing && (
          <>
            <Banner tone="info" message="Check what was filled in. Anything the AI couldn't find is blank — please complete it." />
            <FormFields form={form} update={update} />
            <View style={styles.reviewActions}>
              <Button label="Back" variant="secondary" onPress={() => setStep('input')} style={{ flex: 1 }} />
              <Button label="Publish listing" onPress={handlePublish} loading={submitting} style={{ flex: 1 }} />
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FormFields({ form, update }: { form: FormState; update: <K extends keyof FormState>(k: K, v: FormState[K]) => void }) {
  return (
    <View style={{ gap: spacing.lg }}>
      <Field label="Title">
        <TextInput value={form.title} onChangeText={(v) => update('title', v)} placeholder="3 bedroom duplex, Lekki Phase 1" placeholderTextColor="#8b8d95" style={styles.input} />
      </Field>

      <Field label="Description">
        <TextInput
          value={form.description}
          onChangeText={(v) => update('description', v)}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.textareaSmall]}
        />
      </Field>

      <Field label="Listing type">
        <OptionRow
          options={LISTING_TYPES.map((t) => ({ value: t, label: listingTypeLabel(t) }))}
          selected={form.listingType}
          onSelect={(v) => update('listingType', v as ListingType)}
        />
      </Field>

      <Field label="Property type">
        <OptionRow
          options={PROPERTY_TYPES.map((t) => ({ value: t, label: propertyTypeLabel(t) }))}
          selected={form.propertyType}
          onSelect={(v) => update('propertyType', v as PropertyType)}
        />
      </Field>

      <Field label="Price (₦)">
        <TextInput value={form.priceAmount} onChangeText={(v) => update('priceAmount', v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="8000000" placeholderTextColor="#8b8d95" style={styles.input} />
      </Field>

      <Field label="Price period">
        <OptionRow
          options={PRICE_PERIODS.map((p) => ({ value: p, label: p === 'one_time' ? 'one-off' : p }))}
          selected={form.pricePeriod}
          onSelect={(v) => update('pricePeriod', v as PricePeriod)}
        />
      </Field>

      <Field label="City">
        <TextInput value={form.city} onChangeText={(v) => update('city', v)} placeholder="Lagos" placeholderTextColor="#8b8d95" style={styles.input} />
      </Field>

      <Field label="Area / district (optional)">
        <TextInput value={form.district} onChangeText={(v) => update('district', v)} placeholder="Lekki Phase 1" placeholderTextColor="#8b8d95" style={styles.input} />
      </Field>

      <Field label="State (optional)">
        <TextInput value={form.state} onChangeText={(v) => update('state', v)} placeholder="Lagos" placeholderTextColor="#8b8d95" style={styles.input} />
      </Field>

      <Field label="Street address (optional)">
        <TextInput value={form.address} onChangeText={(v) => update('address', v)} placeholder="12 Admiralty Way" placeholderTextColor="#8b8d95" style={styles.input} />
      </Field>

      <View style={styles.triple}>
        <View style={{ flex: 1 }}>
          <Field label="Bedrooms">
            <TextInput value={form.bedrooms} onChangeText={(v) => update('bedrooms', v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="3" placeholderTextColor="#8b8d95" style={styles.input} />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Bathrooms">
            <TextInput value={form.bathrooms} onChangeText={(v) => update('bathrooms', v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="4" placeholderTextColor="#8b8d95" style={styles.input} />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Size (sqm)">
            <TextInput value={form.sizeSqm} onChangeText={(v) => update('sizeSqm', v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="250" placeholderTextColor="#8b8d95" style={styles.input} />
          </Field>
        </View>
      </View>

      <Field label="Amenities (comma separated)">
        <TextInput value={form.amenities} onChangeText={(v) => update('amenities', v)} placeholder="BQ, pool, parking, 24/7 security" placeholderTextColor="#8b8d95" style={styles.input} />
      </Field>
    </View>
  );
}

function OptionRow({
  options,
  selected,
  onSelect,
}: {
  options: { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <View style={styles.options}>
      {options.map((o) => {
        const active = o.value === selected;
        return (
          <Pressable
            key={o.value}
            onPress={() => onSelect(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={[styles.option, active && styles.optionActive]}
          >
            <Text style={[styles.optionText, active && styles.optionTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ModeButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: active }} style={[styles.modeButton, active && styles.modeButtonActive]}>
      <Text style={[styles.modeText, active && styles.modeTextActive]}>{label}</Text>
    </Pressable>
  );
}

function StepDot({ index, label, active, done }: { index: number; label: string; active: boolean; done: boolean }) {
  return (
    <View style={styles.stepDot}>
      <View style={[styles.dot, (active || done) && styles.dotActive]}>
        <Text style={[styles.dotText, (active || done) && styles.dotTextActive]}>{done ? '✓' : index}</Text>
      </View>
      <Text style={[styles.stepLabel, (active || done) && styles.stepLabelActive]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl, backgroundColor: colors.surface },
  centreText: { fontSize: 15, color: colors.textMuted },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  stepDot: { alignItems: 'center', gap: 4 },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  dotActive: { backgroundColor: colors.trustBlue, borderColor: colors.trustBlue },
  dotText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  dotTextActive: { color: colors.white },
  stepLabel: { fontSize: 11, color: colors.textMuted },
  stepLabelActive: { color: colors.trustBlue, fontWeight: '700' },
  stepLine: { width: 48, height: 1, backgroundColor: colors.border },
  regionRow: { flexDirection: 'row', gap: spacing.sm },
  region: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1 },
  regionActive: { borderColor: colors.trustBlue, backgroundColor: colors.trustBlue },
  regionDisabled: { borderColor: colors.border, backgroundColor: colors.surfaceHigh, opacity: 0.75 },
  regionTextActive: { color: colors.white, fontWeight: '700', fontSize: 13 },
  regionTextDisabled: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
  soonBadge: { backgroundColor: colors.gold, borderRadius: radius.pill, paddingHorizontal: 6, paddingVertical: 1 },
  soonText: { fontSize: 9, fontWeight: '800', color: '#3b2f00' },
  regionHint: { fontSize: 12, color: colors.textMuted, marginTop: -spacing.sm },
  modeRow: { flexDirection: 'row', gap: spacing.sm },
  modeButton: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  modeButtonActive: { backgroundColor: colors.trustBlue, borderColor: colors.trustBlue },
  modeText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  modeTextActive: { color: colors.white },
  aiBox: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  aiTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  textarea: { minHeight: 130, fontSize: 15, color: colors.text, lineHeight: 22 },
  textareaSmall: { minHeight: 100 },
  aiHint: { fontSize: 12, color: colors.textMuted },
  input: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.text,
  },
  triple: { flexDirection: 'row', gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  optionActive: { backgroundColor: colors.trustBlue, borderColor: colors.trustBlue },
  optionText: { fontSize: 12, fontWeight: '600', color: colors.textMuted, textTransform: 'capitalize' },
  optionTextActive: { color: colors.white },
  reviewActions: { flexDirection: 'row', gap: spacing.sm },
});
