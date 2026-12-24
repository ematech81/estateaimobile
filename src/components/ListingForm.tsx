import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { PhotoPicker } from '@/components/PhotoPicker';
import { PROPERTY_TYPES, LISTING_TYPES, PRICE_PERIODS, FEE_LABELS, feeKeys, totalPackage } from '@/lib/listingForm';
import { formatMoney, propertyTypeLabel, listingTypeLabel } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';
import type { CreateListingInput, ListingDraft, ListingType, PricePeriod, PropertyFees, PropertyType } from '@/types/property';

// The listing fields, shared by the create and edit screens.
export interface FormState {
  title: string;
  description: string;
  listingType: ListingType | '';
  propertyType: PropertyType | '';
  priceAmount: string;
  pricePeriod: PricePeriod | '';
  agencyFee: string;
  legalFee: string;
  cautionFee: string;
  otherFee: string;
  state: string;
  city: string;
  district: string;
  address: string;
  bedrooms: string;
  bathrooms: string;
  sizeSqm: string;
  amenities: string;
  // Web addresses, or files still on the phone until the listing is sent.
  photos: string[];
}

// Local-only for now: International listing creation is gated behind the
// "Coming soon" tab, so country/currency are fixed rather than collected.
const COUNTRY = 'Nigeria';
const CURRENCY = 'NGN';

const FEE_FIELDS = { agency: 'agencyFee', legal: 'legalFee', caution: 'cautionFee', other: 'otherFee' } as const;

export function feesToForm(fees: ListingDraft['fees']) {
  const text = (value?: number | null) => (value ? String(value) : '');
  return { agencyFee: text(fees?.agency), legalFee: text(fees?.legal), cautionFee: text(fees?.caution), otherFee: text(fees?.other) };
}

// Only the fees that apply to this listing type, and only those filled in.
function formFees(form: FormState): PropertyFees {
  const fees: PropertyFees = {};
  for (const key of feeKeys(form.listingType)) {
    const amount = Number(form[FEE_FIELDS[key]]);
    if (amount > 0) fees[key] = amount;
  }
  return fees;
}

// Rent is quoted per annum unless the listing already says otherwise.
function period(form: FormState): PricePeriod | '' {
  return form.pricePeriod || (form.listingType === 'rent' ? 'yearly' : '');
}

export const blankForm: FormState = {
  title: '',
  description: '',
  listingType: '',
  propertyType: '',
  priceAmount: '',
  pricePeriod: '',
  ...feesToForm(undefined),
  state: '',
  city: '',
  district: '',
  address: '',
  bedrooms: '',
  bathrooms: '',
  sizeSqm: '',
  amenities: '',
  photos: [],
};

export function draftToForm(draft: ListingDraft): FormState {
  return {
    title: draft.title ?? '',
    description: draft.description ?? '',
    listingType: draft.listingType ?? '',
    propertyType: draft.propertyType ?? '',
    priceAmount: draft.price.amount?.toString() ?? '',
    pricePeriod: draft.price.period ?? '',
    ...feesToForm(draft.fees),
    state: draft.location.state ?? '',
    city: draft.location.city ?? '',
    district: draft.location.district ?? '',
    address: draft.location.address ?? '',
    bedrooms: draft.specifications.bedrooms?.toString() ?? '',
    bathrooms: draft.specifications.bathrooms?.toString() ?? '',
    sizeSqm: draft.specifications.sizeSqm?.toString() ?? '',
    amenities: draft.specifications.amenities.join(', '),
    photos: [],
  };
}

// Customers must be able to see the property, so a listing needs at least this
// many photos. The API enforces the same number (listing.validation.ts).
export const MIN_PHOTOS = 2;

export function validate(form: FormState): string | null {
  if (form.title.trim().length < 5) return 'Title needs at least 5 characters.';
  if (form.description.trim().length < 10) return 'Description needs at least 10 characters.';
  if (!form.listingType) return 'Please select a listing type.';
  if (!form.propertyType) return 'Please select a property type.';
  if (!form.priceAmount || Number(form.priceAmount) <= 0) {
    return form.listingType === 'rent' ? 'Please enter the rent.' : 'Please enter a valid price.';
  }
  if (!period(form)) return 'Please select a price period.';
  if (!form.city.trim()) return 'City is required.';
  if (form.photos.length < MIN_PHOTOS) {
    return `Add at least ${MIN_PHOTOS} photos so customers can see the property. You have added ${form.photos.length}.`;
  }
  return null;
}

export function toCreateInput(form: FormState): CreateListingInput {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    listingType: form.listingType as ListingType,
    propertyType: form.propertyType as PropertyType,
    price: { amount: Number(form.priceAmount), currency: CURRENCY, period: period(form) as PricePeriod },
    fees: formFees(form),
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
    // Callers upload any local files first and pass the web addresses here.
    media: form.photos,
  };
}

export function FormFields({ form, update }: { form: FormState; update: <K extends keyof FormState>(k: K, v: FormState[K]) => void }) {
  const isRent = form.listingType === 'rent';
  const rentIsYearly = isRent && period(form) === 'yearly';
  const fees = formFees(form);
  const total = totalPackage(Number(form.priceAmount) || 0, fees, form.listingType);
  // Rent always shows the total; sale and shortlet only once there's an extra fee.
  const showTotal = isRent || Boolean(fees.other);

  return (
    <View style={styles.form}>
      <Section title="Photos" hint={`At least ${MIN_PHOTOS} photos, so customers can see the property`}>
        <PhotoPicker photos={form.photos} onChange={(v) => update('photos', v)} />
      </Section>

      <Section title="Title">
        <TextInput value={form.title} onChangeText={(v) => update('title', v)} placeholder="3 bedroom duplex, Lekki Phase 1" placeholderTextColor="#8b8d95" style={styles.input} />
      </Section>

      <Section title="Description">
        <TextInput
          value={form.description}
          onChangeText={(v) => update('description', v)}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.textareaSmall]}
        />
      </Section>

      <Section title="Listing type">
        <OptionRow
          options={LISTING_TYPES.map((t) => ({ value: t, label: listingTypeLabel(t) }))}
          selected={form.listingType}
          onSelect={(v) => update('listingType', v as ListingType)}
        />
      </Section>

      <Section title="Property type">
        <OptionRow
          options={PROPERTY_TYPES.map((t) => ({ value: t, label: propertyTypeLabel(t) }))}
          selected={form.propertyType}
          onSelect={(v) => update('propertyType', v as PropertyType)}
        />
      </Section>

      <Section title={rentIsYearly ? 'Rent per annum (₦)' : isRent ? 'Rent (₦)' : 'Price (₦)'}>
        <AmountInput value={form.priceAmount} onChange={(v) => update('priceAmount', v)} placeholder={isRent ? '2500000' : '8000000'} />
      </Section>

      {/* Rent is per annum, so there is nothing to pick unless an older or
          AI-filled listing quotes it another way. */}
      {rentIsYearly ? null : (
        <Section title="Price period">
          <OptionRow
            options={PRICE_PERIODS.map((p) => ({ value: p, label: p === 'one_time' ? 'one-off' : p }))}
            selected={form.pricePeriod}
            onSelect={(v) => update('pricePeriod', v as PricePeriod)}
          />
        </Section>
      )}

      {feeKeys(form.listingType).map((key) => (
        <Section key={key} title={`${FEE_LABELS[key]} (₦)`} optional>
          <AmountInput value={form[FEE_FIELDS[key]]} onChange={(v) => update(FEE_FIELDS[key], v)} placeholder="0" />
        </Section>
      ))}

      {showTotal ? (
        <View style={styles.total}>
          <Text style={styles.totalLabel}>Total package</Text>
          <Text style={styles.totalValue}>{formatMoney(total, CURRENCY)}</Text>
          <Text style={styles.totalHint}>{isRent ? 'Rent plus the fees above' : 'Price plus other fees'}</Text>
        </View>
      ) : null}

      <Section title="City">
        <TextInput value={form.city} onChangeText={(v) => update('city', v)} placeholder="Lagos" placeholderTextColor="#8b8d95" style={styles.input} />
      </Section>

      <Section title="Area / district" optional>
        <TextInput value={form.district} onChangeText={(v) => update('district', v)} placeholder="Lekki Phase 1" placeholderTextColor="#8b8d95" style={styles.input} />
      </Section>

      <Section title="State" optional>
        <TextInput value={form.state} onChangeText={(v) => update('state', v)} placeholder="Lagos" placeholderTextColor="#8b8d95" style={styles.input} />
      </Section>

      <Section title="Street address" optional>
        <TextInput value={form.address} onChangeText={(v) => update('address', v)} placeholder="12 Admiralty Way" placeholderTextColor="#8b8d95" style={styles.input} />
      </Section>

      <View style={styles.triple}>
        <View style={{ flex: 1 }}>
          <Section title="Bedrooms">
            <TextInput value={form.bedrooms} onChangeText={(v) => update('bedrooms', v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="3" placeholderTextColor="#8b8d95" style={styles.input} />
          </Section>
        </View>
        <View style={{ flex: 1 }}>
          <Section title="Bathrooms">
            <TextInput value={form.bathrooms} onChangeText={(v) => update('bathrooms', v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="4" placeholderTextColor="#8b8d95" style={styles.input} />
          </Section>
        </View>
        <View style={{ flex: 1 }}>
          <Section title="Size (sqm)">
            <TextInput value={form.sizeSqm} onChangeText={(v) => update('sizeSqm', v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="250" placeholderTextColor="#8b8d95" style={styles.input} />
          </Section>
        </View>
      </View>

      <Section title="Amenities" hint="Separate with commas">
        <TextInput value={form.amenities} onChangeText={(v) => update('amenities', v)} placeholder="BQ, pool, parking, 24/7 security" placeholderTextColor="#8b8d95" style={styles.input} />
      </Section>
    </View>
  );
}

function Section({
  title,
  optional,
  hint,
  children,
}: {
  title: string;
  optional?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <View style={styles.headingBar} />
        <Text style={styles.headingText}>
          {title}
          {optional ? <Text style={styles.headingOptional}>  optional</Text> : null}
        </Text>
      </View>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
      {children}
    </View>
  );
}

// Digits only, with what was typed echoed back with separators so a missing or
// extra zero is easy to spot.
function AmountInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <TextInput
        value={value}
        onChangeText={(v) => onChange(v.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        placeholder={placeholder}
        placeholderTextColor="#8b8d95"
        style={styles.input}
      />
      {Number(value) >= 1000 ? <Text style={styles.sectionHint}>{formatMoney(Number(value), CURRENCY)}</Text> : null}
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

const styles = StyleSheet.create({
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
  textareaSmall: { minHeight: 100 },
  form: { gap: spacing.xl + spacing.xs },
  section: { gap: spacing.md },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headingBar: { width: 4, height: 18, borderRadius: 2, backgroundColor: colors.emeraldDark },
  headingText: { flex: 1, fontSize: 17, fontWeight: '800', color: colors.trustBlue },
  headingOptional: { fontSize: 12, fontWeight: '500', color: colors.textMuted },
  sectionHint: { fontSize: 13, color: colors.textMuted },
  total: { gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.emeraldDark, backgroundColor: '#e8f9f1' },
  totalLabel: { fontSize: 17, fontWeight: '800', color: colors.trustBlue },
  totalValue: { fontSize: 28, fontWeight: '800', color: colors.emeraldDark },
  totalHint: { fontSize: 12, color: colors.textMuted },
  triple: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  optionActive: { backgroundColor: colors.trustBlue, borderColor: colors.trustBlue },
  optionText: { fontSize: 12, fontWeight: '600', color: colors.textMuted, textTransform: 'capitalize' },
  optionTextActive: { color: colors.white },
});
