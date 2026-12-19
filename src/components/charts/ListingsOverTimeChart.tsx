import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';

// Port of web/src/components/analytics/ListingsOverTimeChart.tsx. React Native
// has no SVG in core, and adding react-native-svg is a native dependency the
// project doesn't need yet — so the line is drawn as absolutely-positioned
// dots joined by thin rotated segments on a measured canvas. Same data, same
// y-axis "nice tick" maths, same tap-to-read and table fallback.

const LINE_COLOR = colors.trustBlue;
const GRID_COLOR = colors.border;
const CHART_HEIGHT = 200;
const PAD_LEFT = 30;

function niceCeil(value: number): number {
  if (value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const magnitude = Math.pow(10, exponent);
  const residual = value / magnitude;
  const niceResidual = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10;
  return niceResidual * magnitude;
}

function computeYAxis(maxValue: number): { max: number; ticks: number[] } {
  const raw = Math.max(maxValue, 1);
  if (raw <= 5) return { max: raw, ticks: Array.from({ length: raw + 1 }, (_, i) => i) };
  const step = niceCeil(raw / 4);
  const ticks: number[] = [];
  let t = 0;
  while (t < raw) {
    ticks.push(t);
    t += step;
  }
  ticks.push(t);
  return { max: t, ticks };
}

function formatMonth(month: string): string {
  const [year, m] = month.split('-').map(Number);
  return new Date(year, (m ?? 1) - 1, 1).toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
}

export function ListingsOverTimeChart({ data }: { data: { month: string; count: number }[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [plotWidth, setPlotWidth] = useState(0);

  if (data.length === 0) {
    return <Text style={styles.empty}>No listings yet — this fills in as you publish.</Text>;
  }

  const { max, ticks } = computeYAxis(Math.max(...data.map((d) => d.count)));
  const usable = Math.max(0, plotWidth - PAD_LEFT);
  const labelEvery = Math.ceil(data.length / 5);

  const xFor = (i: number) =>
    PAD_LEFT + (data.length > 1 ? (i / (data.length - 1)) * usable : usable / 2);
  const yFor = (count: number) => CHART_HEIGHT - (count / max) * (CHART_HEIGHT - 20) - 10;

  const points = data.map((d, i) => ({ ...d, x: xFor(i), y: yFor(d.count) }));
  const current = selected != null ? points[selected] : null;

  return (
    <View>
      <View style={styles.readout}>
        {current ? (
          <Text style={styles.readoutText}>
            <Text style={styles.readoutStrong}>
              {current.count} listing{current.count === 1 ? '' : 's'}
            </Text>{' '}
            · {formatMonth(current.month)}
          </Text>
        ) : (
          <Text style={styles.readoutText}>Tap a point for that month</Text>
        )}
      </View>

      <View style={styles.plotArea} onLayout={(e) => setPlotWidth(e.nativeEvent.layout.width)}>
        {plotWidth > 0 && (
          <>
            {ticks.map((tick) => {
              const y = yFor(tick);
              return (
                <View key={`tick-${tick}`} style={[styles.gridLine, { top: y }]}>
                  <Text style={styles.yLabel}>{tick.toLocaleString()}</Text>
                </View>
              );
            })}

            {/* Segments between consecutive points. Each is a 2px bar centred
                on the midpoint of the two dots and rotated to match the
                slope — RN has no transform-origin, so positioning by centre
                keeps the ends landing on the dots. */}
            {points.slice(1).map((p, i) => {
              const prev = points[i];
              const dx = p.x - prev.x;
              const dy = p.y - prev.y;
              const length = Math.sqrt(dx * dx + dy * dy);
              const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
              const midX = (prev.x + p.x) / 2;
              const midY = (prev.y + p.y) / 2;
              return (
                <View
                  key={`seg-${p.month}`}
                  style={{
                    position: 'absolute',
                    left: midX - length / 2,
                    top: midY - 1,
                    width: length,
                    height: 2,
                    backgroundColor: LINE_COLOR,
                    transform: [{ rotate: `${angle}deg` }],
                  }}
                />
              );
            })}

            {points.map((p, i) => (
              <Pressable
                key={p.month}
                onPress={() => setSelected((s) => (s === i ? null : i))}
                accessibilityRole="button"
                accessibilityLabel={`${formatMonth(p.month)}: ${p.count} listing${p.count === 1 ? '' : 's'}`}
                style={[styles.dotHit, { left: p.x - 16, top: p.y - 16 }]}
              >
                <View style={[styles.dot, selected === i && styles.dotSelected]} />
              </Pressable>
            ))}

            {points.map((p, i) => (
              <View key={`label-${p.month}`} style={[styles.xLabelSlot, { left: p.x - 24, top: CHART_HEIGHT + 6 }]}>
                {i % labelEvery === 0 || i === points.length - 1 ? (
                  <Text style={styles.axisLabel} numberOfLines={1}>
                    {formatMonth(p.month)}
                  </Text>
                ) : null}
              </View>
            ))}

            {/* End label — value at the end. */}
            <View style={[styles.endLabel, { left: points[points.length - 1].x - 16, top: points[points.length - 1].y - 26 }]}>
              <Text style={styles.endLabelText}>{points[points.length - 1].count}</Text>
            </View>
          </>
        )}
      </View>

      <Pressable onPress={() => setTableOpen((v) => !v)} accessibilityRole="button" hitSlop={8}>
        <Text style={styles.tableToggle}>{tableOpen ? 'Hide' : 'View'} as table</Text>
      </Pressable>

      {tableOpen && (
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHead]}>
            <Text style={styles.tableHeadText}>Month</Text>
            <Text style={styles.tableHeadText}>Listings</Text>
          </View>
          {data.map((d) => (
            <View key={d.month} style={styles.tableRow}>
              <Text style={styles.tableCell}>{formatMonth(d.month)}</Text>
              <Text style={styles.tableCell}>{d.count}</Text>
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
  plotArea: { height: CHART_HEIGHT + 24, marginBottom: spacing.sm },
  gridLine: {
    position: 'absolute',
    left: PAD_LEFT,
    right: 0,
    height: 1,
    backgroundColor: GRID_COLOR,
  },
  yLabel: { position: 'absolute', left: -PAD_LEFT, top: -7, fontSize: 10, color: colors.textMuted, width: PAD_LEFT - 6, textAlign: 'right' },
  dotHit: { position: 'absolute', width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: LINE_COLOR, borderWidth: 2, borderColor: colors.white },
  dotSelected: { width: 12, height: 12, borderRadius: 6 },
  xLabelSlot: { position: 'absolute', width: 48, alignItems: 'center' },
  axisLabel: { fontSize: 9, color: colors.textMuted },
  endLabel: { position: 'absolute', width: 32, alignItems: 'center' },
  endLabelText: { fontSize: 12, fontWeight: '800', color: LINE_COLOR },
  tableToggle: { fontSize: 12, color: colors.textMuted, textDecorationLine: 'underline' },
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
