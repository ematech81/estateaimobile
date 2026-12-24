import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useListingGate } from '@/context/ListingGateContext';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, ApiClientError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Banner, Button } from '@/components/ui';
import { useToast } from '@/components/Toast';
import { REVIEW_NOTICE } from '@/lib/listingForm';
import { uploadPhotos } from '@/lib/upload';
import { FormFields, blankForm, draftToForm, toCreateInput, validate, type FormState } from '@/components/ListingForm';
import { colors, radius, spacing } from '@/theme';

type Mode = 'ai' | 'manual';
type Step = 'input' | 'review';

export default function NewListingScreen() {
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();
  const { openLimit, showLimit } = useListingGate();
  const [mode, setMode] = useState<Mode>('manual');
  const [step, setStep] = useState<Step>('input');
  const [rawText, setRawText] = useState('');
  const [form, setForm] = useState<FormState>(blankForm);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  // Arrived here (a link, an old screen) while the plan is full: show the upgrade
  // pop-up on the screen behind instead of an empty form.
  useEffect(() => {
    if (!user) return;
    api
      .getListingQuota()
      .then((q) => {
        if (!q.canList) {
          openLimit(q);
          router.back();
        }
      })
      .catch(() => {
        // Could not check; the server still decides when the listing is sent.
      });
  }, [user, openLimit, router]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // Problems open as a pop-up too: a message at the top of a long form can sit out
  // of sight while the person keeps pressing "Send for review".
  function showProblem(message: string) {
    setError(message);
    Alert.alert('Please check your listing', message);
  }

  function selectMode(next: Mode) {
    setMode(next);
    setError(null);
    setStep('input');
    setForm(blankForm);
  }

  async function handleGenerate() {
    setError(null);
    setGenerating(true);
    try {
      const { draft } = await api.generateListingDraft(rawText);
      setForm((prev) => ({ ...draftToForm(draft), photos: prev.photos }));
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
      showProblem(problem);
      return;
    }
    setError(null);
    setStep('review');
  }

  function handleSend() {
    const problem = validate(form);
    if (problem) {
      showProblem(problem);
      return;
    }
    Alert.alert('Send for review?', REVIEW_NOTICE, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send for review', onPress: () => void publish() },
    ]);
  }

  async function publish() {
    setError(null);
    setSubmitting(true);
    try {
      const photos = await uploadPhotos(
        form.photos,
        (current, total) => setProgress(`Uploading photo ${current} of ${total}…`),
        (local, url) => setForm((prev) => ({ ...prev, photos: prev.photos.map((p) => (p === local ? url : p)) })),
      );
      setProgress(null);
      await api.createListing(toCreateInput({ ...form, photos }));
      toast.show('Sent for review. We will check it within 24 hours.', 'success');
      // Back to the dashboard tab, where the new listing now appears.
      router.dismissTo('/(tabs)/dashboard');
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'LISTING_LIMIT_REACHED') {
        void showLimit();
        setError(err.message);
      } else {
        showProblem(err instanceof ApiClientError ? err.message : 'Could not publish this listing');
      }
    } finally {
      setProgress(null);
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <View style={styles.centre}>
        <Text style={styles.centreText}>Sign in to list a property.</Text>
        <Button label="Sign in" onPress={() => router.push('/(auth)/login')} />
        <Button label="Create an agent account" variant="secondary" onPress={() => router.push('/(auth)/register')} />
      </View>
    );
  }

  const reviewing = step === 'review';

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottom }]} keyboardShouldPersistTaps="handled">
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
              <ModeButton label="📝 Manual entry" active={mode === 'manual'} onPress={() => selectMode('manual')} />
              <ModeButton label="✨ AI-assisted" active={mode === 'ai'} onPress={() => selectMode('ai')} />
            </View>

            {mode === 'ai' ? (
              <View style={styles.aiBox}>
                <Text style={styles.aiTitle}>Describe the property in your own words</Text>
                <TextInput
                  value={rawText}
                  onChangeText={setRawText}
                  maxLength={4000}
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
            <Banner tone="info" message={mode === 'ai' ? "Check what was filled in. Anything the AI couldn't find is blank — please complete it." : 'Check your details, then send it for review.'} />
            <FormFields form={form} update={update} />
            <Banner tone="info" message={REVIEW_NOTICE} />
            {progress ? <Text style={styles.aiHint}>{progress}</Text> : null}
            {error ? <Banner message={error} /> : null}
            <View style={styles.reviewActions}>
              <Button label="Back" variant="secondary" onPress={() => setStep('input')} style={{ flex: 1 }} />
              <Button label="Send for Review" onPress={handleSend} loading={submitting} style={{ flex: 1 }} />
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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
  aiHint: { fontSize: 12, color: colors.textMuted },
  reviewActions: { flexDirection: 'row', gap: spacing.sm },
});
