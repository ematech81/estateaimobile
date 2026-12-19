import { Text, TextProps, StyleSheet } from 'react-native';
import { colors } from '@/theme';

// Small typographic scale; weights are explicit because Android ignores
// fontWeight on some system fonts otherwise.
export function H1(props: TextProps) {
  return <Text {...props} style={[styles.h1, props.style]} />;
}
export function H2(props: TextProps) {
  return <Text {...props} style={[styles.h2, props.style]} />;
}
export function Body(props: TextProps) {
  return <Text {...props} style={[styles.body, props.style]} />;
}
export function Muted(props: TextProps) {
  return <Text {...props} style={[styles.muted, props.style]} />;
}
export function Label(props: TextProps) {
  return <Text {...props} style={[styles.label, props.style]} />;
}

const styles = StyleSheet.create({
  h1: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  h2: { fontSize: 19, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 22 },
  muted: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.4, textTransform: 'uppercase' },
});
