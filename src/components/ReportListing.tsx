import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/ui';
import { api, ApiClientError } from '@/lib/api';
import { colors, radius, spacing } from '@/theme';

const REASONS = [
  ['scam', 'Suspected scam or fraud'],
  ['wrong_info', 'Wrong price or details'],
  ['unavailable', 'Already rented or sold'],
  ['duplicate', 'Duplicate listing'],
  ['offensive', 'Offensive content'],
  ['other', 'Something else'],
] as const;

export function ReportListing({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!reason) return setError('Choose a reason.');
    setError(null);
    setSending(true);
    try {
      await api.reportListing(listingId, { reason, details: details.trim() || undefined });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not send your report. Please try again.');
    } finally {
      setSending(false);
    }
  }

  if (sent) return <Text style={styles.thanks}>Thank you. Our team will check this listing.</Text>;

  if (!open) {
    return (
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={8}>
        <Text style={styles.link}>⚑ Report this listing</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Report this listing</Text>
      <View style={styles.reasons}>
        {REASONS.map(([value, label]) => (
          <Pressable
            key={value}
            onPress={() => setReason(value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: reason === value }}
            style={[styles.reason, reason === value && styles.reasonActive]}
          >
            <Text style={[styles.reasonText, reason === value && styles.reasonTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={details}
        onChangeText={setDetails}
        maxLength={1000}
        multiline
        textAlignVertical="top"
        placeholder="What happened? (optional)"
        placeholderTextColor="#8b8d95"
        style={styles.input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button label="Send report" onPress={submit} loading={sending} />
      <Button label="Cancel" variant="secondary" onPress={() => setOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  link: { fontSize: 14, fontWeight: '700', color: colors.error, paddingVertical: spacing.sm },
  thanks: { fontSize: 14, color: colors.emeraldDark },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  reason: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  reasonActive: { backgroundColor: colors.trustBlue, borderColor: colors.trustBlue },
  reasonText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  reasonTextActive: { color: colors.white },
  input: {
    minHeight: 80,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontSize: 14,
    color: colors.text,
  },
  error: { fontSize: 13, color: colors.error },
});
