import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';

// Port of web/src/components/analytics/ViewsOverTimeChart.tsx. The web chart
// is hover-driven; on touch there is no hover, so a tap selects a bar and the
// readout above the chart shows that day. The "View as table" fallback is
// kept — it's useful on small screens where individual bars are thin.

const BAR_COLOR = colors.trustBlue;
const CHART_HEIGHT = 160;

function formatDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function ViewsOverTimeChart({ data }: { data: { date: string; views: number }[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [tableOpen, setTableOpen] = useState(false);

  if (data.length === 0) {
    return <Text style={styles.empty}>No views recorded in this period yet.</Text>;
  }

  const max = Math.max(1, ...data.map((d) => d.views));
  const current = selected != null ? data[selected] : null;
  const labelEvery = Math.ceil(data.length / 6);

  return (
    <View>
      <View style={styles.readout}>
        {current ? (
          <Text style={styles.readoutText}>
            <Text style={styles.readoutStrong}>
              {current.views} view{current.views === 1 ? '' : 's'}
            </Text>{' '}
            · {formatDay(current.date)}
          </Text>
        ) : (
          <Text style={styles.readoutText}>Tap a bar for that day&apos;s views</Text>
        )}
      </View>

      <View style={styles.plot}>
        {data.map((d, i) => (
          <Pressable
            key={d.date}
            onPress={() => setSelected((s) => (s === i ? null : i))}
            accessibilityRole="button"
            accessibilityLabel={`${formatDay(d.date)}: ${d.views} view${d.views === 1 ? '' : 's'}`}
            style={styles.barSlot}
          >
            <View
              style={{
                width: '100%',
                height: d.views === 0 ? 2 : Math.max(3, (d.views / max) * CHART_HEIGHT),
                borderRadius: 2,
                backgroundColor: BAR_COLOR,
                opacity: d.views === 0 ? 0.15 : selected === i ? 1 : 0.8,
              }}
            />
          </Pressable>
        ))}
      </View>

      <View style={styles.axis}>
        {data.map((d, i) => (
          <View key={d.date} style={styles.axisSlot}>
            {i % labelEvery === 0 ? <Text style={styles.axisLabel}>{formatDay(d.date)}</Text> : null}
          </View>
        ))}
      </View>

      <Pressable onPress={() => setTableOpen((v) => !v)} accessibilityRole="button" hitSlop={8}>
        <Text style={styles.tableToggle}>{tableOpen ? 'Hide' : 'View'} as table</Text>
      </Pressable>

      {tableOpen && (
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHead]}>
            <Text style={styles.tableHeadText}>Day</Text>
            <Text style={styles.tableHeadText}>Views</Text>
          </View>
          {data.map((d) => (
            <View key={d.date} style={styles.tableRow}>
              <Text style={styles.tableCell}>{formatDay(d.date)}</Text>
              <Text style={styles.tableCell}>{d.views}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 14, color: colors.textMuted },
  readout: { height: 20, justifyContent: 'center', marginBottom: spacing.sm },
  readoutText: { fontSize: 12, color: colors.textMuted },
  readoutStrong: { fontWeight: '800', color: colors.text },
  plot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: CHART_HEIGHT,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  axis: { flexDirection: 'row', gap: 2, marginTop: 4 },
  axisSlot: { flex: 1, alignItems: 'center' },
  axisLabel: { fontSize: 9, color: colors.textMuted },
  tableToggle: { fontSize: 12, color: colors.textMuted, textDecorationLine: 'underline', marginTop: spacing.md },
  table: { marginTop: spacing.sm },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableHead: { borderBottomColor: colors.textMuted },
  tableHeadText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  tableCell: { fontSize: 12, color: colors.text },
});
