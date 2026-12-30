import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPlayerImage } from '@/data/playerImages';
import { accentGradient, colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ title, children }: PropsWithChildren<{ title: string }>) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <Text style={styles.screenTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  icon?: IconName;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, variant = 'primary', icon, disabled, compact, style }: ButtonProps) {
  const content = (
    <>
      {icon && <Ionicons name={icon} size={compact ? 16 : 20} color={colors.text} />}
      <Text style={[styles.buttonLabel, compact && styles.buttonLabelCompact]} numberOfLines={1}>
        {label}
      </Text>
    </>
  );
  const inner = [styles.buttonInner, compact && styles.buttonInnerCompact];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled, style]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={inner}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[inner, styles.secondary]}>{content}</View>
      )}
    </Pressable>
  );
}

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** `radio` bei Einfachauswahl, `checkbox` bei Mehrfachauswahl. */
  role: 'radio' | 'checkbox';
}

export function Chip({ label, selected, onPress, role }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
    >
      <Text style={styles.chipLabel}>{label}</Text>
    </Pressable>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  format?: (value: T) => string;
}

export function SingleChoice<T extends string>({ label, options, value, onChange, format }: ChoiceProps<T>) {
  return (
    <Field label={label}>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {options.map((option) => (
          <Chip
            key={option}
            role="radio"
            label={format ? format(option) : option}
            selected={option === value}
            onPress={() => onChange(option)}
          />
        ))}
      </View>
    </Field>
  );
}

interface MultiChoiceProps<T extends string> {
  label: string;
  options: readonly T[];
  values: T[];
  onChange: (values: T[]) => void;
}

export function MultiChoice<T extends string>({ label, options, values, onChange }: MultiChoiceProps<T>) {
  const toggle = (option: T) =>
    onChange(values.includes(option) ? values.filter((value) => value !== option) : [...values, option]);
  return (
    <Field label={label}>
      <View style={styles.chips}>
        {options.map((option) => (
          <Chip
            key={option}
            role="checkbox"
            label={option}
            selected={values.includes(option)}
            onPress={() => toggle(option)}
          />
        ))}
      </View>
    </Field>
  );
}

export function Field({ label, children }: PropsWithChildren<{ label: string }>) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

export function Avatar({ imageKey, size }: { imageKey: string; size: number }) {
  return (
    <Image
      source={getPlayerImage(imageKey)}
      style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: colors.surfaceRaised }}
      contentFit="cover"
      contentPosition={{ top: '14%', left: '50%' }}
      accessible={false}
    />
  );
}

interface EmptyStateProps {
  icon: IconName;
  title: string;
  text: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={44} color={colors.textMuted} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenTitle: { color: colors.text, fontSize: 30, fontWeight: '800', paddingHorizontal: 20, marginBottom: 16 },
  button: { borderRadius: 14 },
  buttonInner: {
    minHeight: 50,
    paddingHorizontal: 18,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonInnerCompact: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12 },
  secondary: { backgroundColor: colors.surfaceRaised },
  buttonLabel: { color: colors.text, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  buttonLabelCompact: { fontSize: 14 },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { borderColor: colors.purple, backgroundColor: 'rgba(139,92,246,0.32)' },
  chipLabel: { color: colors.text, fontSize: 14, fontWeight: '600' },
  field: { gap: 10 },
  fieldLabel: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  emptyTitle: { color: colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: 10 },
});
