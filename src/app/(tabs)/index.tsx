import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { api, ApiClientError, type SearchParams } from '@/lib/api';
import { PropertyCard } from '@/components/PropertyCard';
import { PROPERTY_TYPES } from '@/lib/listingForm';
import { propertyTypeLabel } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';
import type { PropertyType, PublicProperty } from '@/types/property';

// Port of web/src/app/page.tsx — the Phase 2 consumer search homepage.
//
// Deliberate differences from web, to match the brief (International shows
// "Coming soon" on mobile) and the absence of an external data source:
// - The web's 'International' toggle is a live filter. Here it is shown but
//   gated behind "Coming soon", so `international` is never sent.
// - Save Search / Get Alerts are inert placeholders in web; on mobile they
//   are rendered disabled rather than looking tappable.
const PAGE_SIZE = 12;

type FilterKey = 'location' | 'price' | 'type' | null;

export default function SearchScreen() {
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [propertyTypeFilter, setPropertyTypeFilter] = useState<PropertyType | ''>('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [listings, setListings] = useState<PublicProperty[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searching, setSearching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [openFilter, setOpenFilter] = useState<FilterKey>(null);
  const [comingSoon, setComingSoon] = useState<null | 'international' | 'save' | 'alerts'>(null);

  const fetchListings = useCallback(
    async (overrides: { page?: number; q?: string; city?: string; propertyType?: PropertyType | ''; minPrice?: string; maxPrice?: string } = {}) => {
      const q = (overrides.q ?? query).trim();
      const city = (overrides.city ?? cityFilter).trim();
      const propertyType = overrides.propertyType ?? propertyTypeFilter;
      const min = overrides.minPrice ?? minPrice;
      const max = overrides.maxPrice ?? maxPrice;
      const nextPage = overrides.page ?? 1;

      setError(null);
      setSearching(true);
      try {
        const params: SearchParams = { page: nextPage, limit: PAGE_SIZE };
        if (q) params.q = q;
        if (city) params.city = city;
        if (propertyType) params.propertyType = propertyType as PropertyType;
        if (min) params.minPrice = Number(min);
        if (max) params.maxPrice = Number(max);

        const res = await api.searchListings(params);
        setListings(res.listings);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotal(res.total);
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Could not load listings right now.');
        setListings([]);
        setTotalPages(1);
        setTotal(0);
      } finally {
        setSearching(false);
      }
    },
    [query, cityFilter, propertyTypeFilter, minPrice, maxPrice],
  );

  useEffect(() => {
    void fetchListings({ page: 1 });
    // First load only — the web's useEffect has the same scoping.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearFilters() {
    setCityFilter('');
    setPropertyTypeFilter('');
    setMinPrice('');
    setMaxPrice('');
    void fetchListings({ page: 1, city: '', propertyType: '', minPrice: '', maxPrice: '' });
  }

  const hasFilters = !!(cityFilter || propertyTypeFilter || minPrice || maxPrice);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={listings ?? []}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => void fetchListings({ page: 1 })}
            tintColor={colors.trustBlue}
          />
        }
        ListHeaderComponent={
          <View>
            {/* Hero search */}
            <View style={styles.hero}>
              <Text style={styles.heroTitle}>Find Your Perfect Property with AI</Text>
              <Text style={styles.heroBody}>
                Search listings from property owners, agents and agencies, then contact them directly —
                starting in Nigeria, expanding worldwide.
              </Text>

              <View style={styles.searchBox}>
                <Text style={styles.searchIcon}>✨</Text>
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  multiline
                  textAlignVertical="top"
                  placeholder="e.g., 3-bedroom apartment in Lekki, ₦5M - ₦8M, with a pool and 24/7 power"
                  placeholderTextColor="#b3b5bd"
                  style={styles.searchInput}
                />
                <View style={styles.searchButtonWrap}>
                  <Pressable
                    onPress={() => void fetchListings({ page: 1 })}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.searchButton, pressed && { opacity: 0.85 }]}
                  >
                    {searching ? (
                      <ActivityIndicator color={colors.white} size="small" />
                    ) : (
                      <Text style={styles.searchButtonText}>Search 🔍</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              <FilterPill
                label="Location"
                activeLabel={cityFilter ? `Location: ${cityFilter}` : undefined}
                onPress={() => setOpenFilter('location')}
              />
              <FilterPill
                label="Price Range"
                activeLabel={minPrice || maxPrice ? `Price: ${minPrice || '0'} – ${maxPrice || '∞'}` : undefined}
                onPress={() => setOpenFilter('price')}
              />
              <FilterPill
                label="Property Type"
                activeLabel={propertyTypeFilter ? propertyTypeLabel(propertyTypeFilter) : undefined}
                onPress={() => setOpenFilter('type')}
              />
              <Pressable
                onPress={() => setComingSoon('international')}
                accessibilityRole="button"
                accessibilityLabel="International listings, coming soon"
                style={({ pressed }) => [styles.filterPill, styles.filterPillGated, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.filterText}>🌐 International</Text>
                <View style={styles.soonBadge}>
                  <Text style={styles.soonText}>Soon</Text>
                </View>
              </Pressable>
            </ScrollView>

            <View style={styles.secondaryRow}>
              <Pressable onPress={() => setComingSoon('save')} accessibilityRole="button" hitSlop={6} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>🔖 Save Search</Text>
              </Pressable>
              <Pressable onPress={() => setComingSoon('alerts')} accessibilityRole="button" hitSlop={6} style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>🔔 Get Alerts</Text>
              </Pressable>
              {hasFilters && (
                <Pressable onPress={clearFilters} accessibilityRole="button" hitSlop={6} style={styles.secondaryButton}>
                  <Text style={[styles.secondaryText, { color: colors.error }]}>Clear</Text>
                </Pressable>
              )}
            </View>

            {/* Results heading */}
            <View style={styles.resultsHead}>
              <Text style={styles.resultsTitle}>Top Matches for You</Text>
              {!searching && total > 0 && <Text style={styles.resultsCount}>{total.toLocaleString()} properties</Text>}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <PropertyCard
            listing={item}
            onDetails={() => router.push(`/property/${item._id}`)}
            onContact={() => router.push(`/property/${item._id}`)}
          />
        )}
        ListEmptyComponent={
          searching ? (
            <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.trustBlue} />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                {error ??
                  'No properties match yet — our listing base is growing city by city. Check back soon, or broaden your search.'}
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          <View>
            {!searching && (listings?.length ?? 0) > 0 && totalPages > 1 && (
              <View style={styles.pagination}>
                <Pressable
                  onPress={() => void fetchListings({ page: Math.max(1, page - 1) })}
                  disabled={page <= 1}
                  accessibilityRole="button"
                  style={[styles.pageButton, page <= 1 && styles.pageButtonDisabled]}
                >
                  <Text style={styles.pageText}>‹ Previous</Text>
                </Pressable>
                <Text style={styles.pageInfo}>
                  Page {page} of {totalPages}
                </Text>
                <Pressable
                  onPress={() => void fetchListings({ page: Math.min(totalPages, page + 1) })}
                  disabled={page >= totalPages}
                  accessibilityRole="button"
                  style={[styles.pageButton, page >= totalPages && styles.pageButtonDisabled]}
                >
                  <Text style={styles.pageText}>Next ›</Text>
                </Pressable>
              </View>
            )}

            {/* Supply-side CTA — always shown, per Section 6 it is not the
                zero-results fallback. */}
            <View style={styles.cta}>
              <Text style={styles.ctaTitle}>Can&apos;t find exactly what you need?</Text>
              <Text style={styles.ctaBody}>
                Our inventory is growing daily. Save your search to get notified — or if you&apos;re an
                agent or agency anywhere in the world, start listing properties today.
              </Text>
              <View style={styles.ctaButtons}>
                <Pressable
                  onPress={() => router.push('/(auth)/register')}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.ctaSecondary, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.ctaSecondaryText}>Become an Agent</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push('/(auth)/register')}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.ctaPrimary, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.ctaPrimaryText}>List Property</Text>
                </Pressable>
              </View>
            </View>
          </View>
        }
      />

      {/* Filter sheets */}
      <LocationSheet
        visible={openFilter === 'location'}
        initial={cityFilter}
        onClose={() => setOpenFilter(null)}
        onApply={(value) => {
          setCityFilter(value);
          setOpenFilter(null);
          void fetchListings({ city: value, page: 1 });
        }}
      />

      <PriceSheet
        visible={openFilter === 'price'}
        initialMin={minPrice}
        initialMax={maxPrice}
        onClose={() => setOpenFilter(null)}
        onApply={(min, max) => {
          setMinPrice(min);
          setMaxPrice(max);
          setOpenFilter(null);
          void fetchListings({ minPrice: min, maxPrice: max, page: 1 });
        }}
      />

      <TypeSheet
        visible={openFilter === 'type'}
        initial={propertyTypeFilter}
        onClose={() => setOpenFilter(null)}
        onApply={(value) => {
          setPropertyTypeFilter(value);
          setOpenFilter(null);
          void fetchListings({ propertyType: value, page: 1 });
        }}
      />

      <ComingSoonSheet
        kind={comingSoon}
        onClose={() => setComingSoon(null)}
        onListProperty={() => {
          setComingSoon(null);
          router.push('/(auth)/register');
        }}
      />
    </SafeAreaView>
  );
}

function FilterPill({ label, activeLabel, onPress }: { label: string; activeLabel?: string; onPress: () => void }) {
  const active = !!activeLabel;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={activeLabel ?? label}
      style={({ pressed }) => [styles.filterPill, active && styles.filterPillActive, pressed && { opacity: 0.85 }]}
    >
      <Text style={[styles.filterText, active && styles.filterTextActive]} numberOfLines={1}>
        {activeLabel ?? label}
      </Text>
      <Text style={[styles.chevron, active && styles.filterTextActive]}>v</Text>
    </Pressable>
  );
}

// --- Sheets -------------------------------------------------------------
// A bottom-sheet stand-in for the web's small popover filters, so the same
// "type a value, press Apply" interaction works on a touch screen.
function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.sheet}>
        <Text style={styles.sheetTitle}>{title}</Text>
        {children}
      </View>
    </Modal>
  );
}

function LocationSheet({
  visible,
  initial,
  onClose,
  onApply,
}: {
  visible: boolean;
  initial: string;
  onClose: () => void;
  onApply: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    if (visible) setValue(initial);
  }, [visible, initial]);

  return (
    <Sheet visible={visible} title="Filter by location" onClose={onClose}>
      <TextInput
        value={value}
        onChangeText={setValue}
        placeholder="e.g. Lekki, Austin…"
        placeholderTextColor="#8b8d95"
        style={styles.sheetInput}
      />
      <Pressable onPress={() => onApply(value)} accessibilityRole="button" style={styles.sheetApply}>
        <Text style={styles.sheetApplyText}>Apply</Text>
      </Pressable>
    </Sheet>
  );
}

function PriceSheet({
  visible,
  initialMin,
  initialMax,
  onClose,
  onApply,
}: {
  visible: boolean;
  initialMin: string;
  initialMax: string;
  onClose: () => void;
  onApply: (min: string, max: string) => void;
}) {
  const [min, setMin] = useState(initialMin);
  const [max, setMax] = useState(initialMax);
  useEffect(() => {
    if (visible) {
      setMin(initialMin);
      setMax(initialMax);
    }
  }, [visible, initialMin, initialMax]);

  return (
    <Sheet visible={visible} title="Price range" onClose={onClose}>
      <TextInput
        value={min}
        onChangeText={(v) => setMin(v.replace(/[^0-9]/g, ''))}
        placeholder="Min"
        placeholderTextColor="#8b8d95"
        keyboardType="number-pad"
        style={styles.sheetInput}
      />
      <TextInput
        value={max}
        onChangeText={(v) => setMax(v.replace(/[^0-9]/g, ''))}
        placeholder="Max"
        placeholderTextColor="#8b8d95"
        keyboardType="number-pad"
        style={styles.sheetInput}
      />
      <Pressable onPress={() => onApply(min, max)} accessibilityRole="button" style={styles.sheetApply}>
        <Text style={styles.sheetApplyText}>Apply</Text>
      </Pressable>
    </Sheet>
  );
}

function TypeSheet({
  visible,
  initial,
  onClose,
  onApply,
}: {
  visible: boolean;
  initial: PropertyType | '';
  onClose: () => void;
  onApply: (value: PropertyType | '') => void;
}) {
  return (
    <Sheet visible={visible} title="Property type" onClose={onClose}>
      <View style={styles.typeOptions}>
        <TypeOption label="Any type" active={initial === ''} onPress={() => onApply('')} />
        {PROPERTY_TYPES.map((t) => (
          <TypeOption key={t} label={propertyTypeLabel(t)} active={initial === t} onPress={() => onApply(t)} />
        ))}
      </View>
    </Sheet>
  );
}

function TypeOption({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      style={[styles.typeOption, active && styles.typeOptionActive]}
    >
      <Text style={[styles.typeOptionText, active && styles.typeOptionTextActive]}>{label}</Text>
    </Pressable>
  );
}

function ComingSoonSheet({
  kind,
  onClose,
  onListProperty,
}: {
  kind: null | 'international' | 'save' | 'alerts';
  onClose: () => void;
  onListProperty: () => void;
}) {
  const copy: Record<'international' | 'save' | 'alerts', { title: string; body: string }> = {
    international: {
      title: 'International listings — coming soon 🌍',
      body: "We're onboarding verified agents outside Nigeria. Until then, search Nigerian properties — our listing base is growing city by city.",
    },
    save: {
      title: 'Save Search — coming soon',
      body: 'Soon you’ll be able to save a search and come back to it later.',
    },
    alerts: {
      title: 'Get Alerts — coming soon',
      body: 'Soon we’ll email you when a property matching your search is listed.',
    },
  };

  const active = kind !== null;
  return (
    <Modal visible={active} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      {active && (
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>{copy[kind].title}</Text>
          <Text style={styles.sheetBody}>{copy[kind].body}</Text>
          {kind === 'international' && (
            <Pressable onPress={onListProperty} accessibilityRole="button" style={styles.sheetApply}>
              <Text style={styles.sheetApplyText}>List a property</Text>
            </Pressable>
          )}
          <Pressable onPress={onClose} accessibilityRole="button" style={styles.sheetDismiss}>
            <Text style={styles.sheetDismissText}>Close</Text>
          </Pressable>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  hero: { paddingVertical: spacing.xl, gap: spacing.md, alignItems: 'center' },
  heroTitle: { fontSize: 27, fontWeight: '800', color: colors.trustBlue, textAlign: 'center', letterSpacing: -0.5 },
  heroBody: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22, marginBottom: spacing.sm },
  searchBox: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingTop: spacing.md,
    paddingLeft: 34,
    paddingRight: spacing.md,
    paddingBottom: 60,
  },
  searchIcon: { position: 'absolute', left: spacing.md, top: spacing.md, fontSize: 16 },
  searchInput: { minHeight: 90, fontSize: 15, color: colors.text, lineHeight: 22 },
  searchButtonWrap: { position: 'absolute', right: spacing.md, bottom: spacing.md },
  searchButton: {
    backgroundColor: colors.trustBlue,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    minWidth: 104,
    alignItems: 'center',
  },
  searchButtonText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  filterRow: { gap: spacing.sm, paddingBottom: spacing.sm },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    maxWidth: 240,
  },
  filterPillActive: { borderColor: colors.trustBlue, backgroundColor: colors.surfaceLow },
  filterPillGated: { opacity: 0.9 },
  filterText: { fontSize: 13, fontWeight: '600', color: colors.text },
  filterTextActive: { color: colors.trustBlue },
  chevron: { fontSize: 10, color: colors.textMuted, marginTop: 2 },
  soonBadge: { backgroundColor: colors.gold, borderRadius: radius.pill, paddingHorizontal: 6, paddingVertical: 1 },
  soonText: { fontSize: 9, fontWeight: '800', color: '#3b2f00' },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.md,
    marginBottom: spacing.lg,
  },
  secondaryButton: { paddingVertical: 2 },
  secondaryText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  resultsHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: spacing.lg },
  resultsTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
  resultsCount: { fontSize: 12, color: colors.textMuted },
  empty: { padding: spacing.xl, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  emptyText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.lg },
  pageButton: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  pageButtonDisabled: { opacity: 0.4 },
  pageText: { fontSize: 13, fontWeight: '600', color: colors.trustBlue },
  pageInfo: { fontSize: 12, color: colors.textMuted },
  cta: {
    marginTop: spacing.xl,
    backgroundColor: '#e5eeff',
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  ctaTitle: { fontSize: 18, fontWeight: '700', color: colors.trustBlue },
  ctaBody: { fontSize: 14, color: colors.textMuted, lineHeight: 21 },
  ctaButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  ctaSecondary: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.trustBlue,
    backgroundColor: colors.card,
  },
  ctaSecondaryText: { fontSize: 13, fontWeight: '600', color: colors.trustBlue },
  ctaPrimary: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.trustBlue },
  ctaPrimaryText: { fontSize: 13, fontWeight: '700', color: colors.white },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11,28,48,0.35)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  sheetBody: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  sheetInput: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    color: colors.text,
  },
  sheetApply: { backgroundColor: colors.trustBlue, borderRadius: radius.md, alignItems: 'center', paddingVertical: 12 },
  sheetApplyText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  sheetDismiss: { alignItems: 'center', paddingVertical: 6 },
  sheetDismissText: { fontSize: 14, color: colors.textMuted },
  typeOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  typeOption: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  typeOptionActive: { backgroundColor: colors.trustBlue, borderColor: colors.trustBlue },
  typeOptionText: { fontSize: 12, fontWeight: '600', color: colors.textMuted, textTransform: 'capitalize' },
  typeOptionTextActive: { color: colors.white },
});
