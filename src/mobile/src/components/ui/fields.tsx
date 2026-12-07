import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors, radius, spacing } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type FieldProps = TextInputProps & {
  label: string;
  error?: string;
  /** Texto curto à direita do rótulo (ex.: "Mínimo 8 caracteres"). */
  hint?: string;
  /** Ícone à esquerda do campo (Ionicons), como nos wireframes. */
  icon?: IconName;
  /** Campo somente leitura, estilo "cadeado" (ex.: CPF que não muda). */
  locked?: boolean;
};

/** Campo de texto rotulado, com ícone opcional e mensagem de erro acessível. */
export function TextField({ label, error, hint, icon, locked, style, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        {locked ? <Ionicons name="lock-closed" size={14} color={colors.textMuted} /> : null}
      </View>
      <View style={[styles.inputRow, locked && styles.inputRowLocked, !!error && styles.inputError]}>
        {icon ? <Ionicons name={icon} size={20} color={colors.primary} style={styles.leftIcon} /> : null}
        <TextInput
          placeholderTextColor={colors.placeholder}
          editable={!locked}
          style={[styles.input, locked && styles.inputTextLocked, style]}
          {...input}
        />
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Campo de senha com ícone de cadeado e alternância de visibilidade (olho). */
export function PasswordField({ label, error, hint, icon = 'lock-closed-outline', style, ...input }: Omit<FieldProps, 'locked'>) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <View style={[styles.inputRow, !!error && styles.inputError]}>
        {icon ? <Ionicons name={icon} size={20} color={colors.primary} style={styles.leftIcon} /> : null}
        <TextInput
          placeholderTextColor={colors.placeholder}
          secureTextEntry={!visible}
          style={[styles.input, style]}
          {...input}
        />
        <Pressable
          onPress={() => setVisible((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
          hitSlop={8}
          style={styles.toggle}
        >
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.primary} />
        </Pressable>
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Caixa de seleção com rótulo (ex.: "Lembrar de mim", termos de uso). */
export function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={styles.checkboxRow}
      hitSlop={6}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Ionicons name="checkmark" size={15} color={colors.primaryText} /> : null}
      </View>
      <Text style={styles.checkboxLabel}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 13, fontWeight: '700', color: colors.text },
  hint: { fontSize: 12, fontWeight: '600', color: colors.primary },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    minHeight: 50,
  },
  inputRowLocked: { backgroundColor: colors.surfaceAlt },
  inputError: { borderColor: colors.danger },
  leftIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 12, fontSize: 16, color: colors.text },
  inputTextLocked: { color: colors.textMuted },
  toggle: { paddingLeft: spacing.sm },
  error: { color: colors.danger, fontSize: 13 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  boxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkboxLabel: { flexShrink: 1, minWidth: 0, fontSize: 14, color: colors.text },
});
