import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, spacing } from '@/theme';

// Labelled text input with an optional leading icon — matches the web's
// "input-standard" look (bordered rounded field, icon inset on the left).
export function AuthField({
  label,
  icon,
  error,
  style,
  ...inputProps
}: TextInputProps & { label: string; icon?: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
        <TextInput
          {...inputProps}
          placeholderTextColor="#8b8d95"
          style={[styles.input, icon ? styles.inputWithIcon : null, style]}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

// Password field with a show/hide toggle, mirroring the web's eye button.
export function PasswordField({
  label,
  action,
  ...inputProps
}: Omit<TextInputProps, 'secureTextEntry'> & { label: string; action?: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {action}
      </View>
      <View style={styles.inputWrap}>
        <Text style={styles.icon}>🔒</Text>
        <TextInput
          {...inputProps}
          secureTextEntry={!visible}
          placeholderTextColor="#8b8d95"
          style={[styles.input, styles.inputWithIcon, styles.inputWithTrailing]}
        />
        <Pressable
          onPress={() => setVisible((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          style={styles.trailing}
          hitSlop={8}
        >
          <Text style={styles.trailingIcon}>{visible ? '🙈' : '👁️'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={styles.checkboxRow}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>{checked ? <Text style={styles.tick}>✓</Text> : null}</View>
      <Text style={styles.checkboxLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inputWrap: { position: 'relative', justifyContent: 'center' },
  icon: { position: 'absolute', left: spacing.md, fontSize: 15, zIndex: 1 },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    color: colors.text,
  },
  inputWithIcon: { paddingLeft: 40 },
  inputWithTrailing: { paddingRight: 44 },
  trailing: { position: 'absolute', right: spacing.md, padding: 4 },
  trailingIcon: { fontSize: 15 },
  error: { fontSize: 12, color: colors.error },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  box: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  boxChecked: { backgroundColor: colors.trustBlue, borderColor: colors.trustBlue },
  tick: { color: colors.white, fontSize: 12, fontWeight: '800' },
  checkboxLabel: { fontSize: 13, color: colors.textMuted },
});
