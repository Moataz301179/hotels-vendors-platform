import { Pressable, Text, View } from 'react-native';
import { theme, radius, spacing, typography, themedStyles } from '../theme';
import { rtlRow } from './ui';

export function Stepper({
  steps,
  current,
  rtl,
}: {
  steps: string[];
  current: number;
  rtl: boolean;
}) {
  return (
    <View style={[styles.row, rtlRow(rtl)]}>
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <View key={step} style={[styles.step, rtlRow(rtl)]}>
            <View style={[styles.dot, done && styles.dotDone, active && styles.dotActive]}>
              <Text style={[styles.dotText, (done || active) && styles.dotTextActive]}>{index + 1}</Text>
            </View>
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {step}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = 999999,
  rtl,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  rtl: boolean;
}) {
  return (
    <View style={[styles.qty, rtlRow(rtl)]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rtl ? 'إنقاص' : 'Decrease'}
        onPress={() => onChange(Math.max(min, value - 1))}
        style={styles.qtyButton}
      >
        <Text style={styles.qtyButtonText}>−</Text>
      </Pressable>
      <Text style={styles.qtyValue}>{value}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rtl ? 'زيادة' : 'Increase'}
        onPress={() => onChange(Math.min(max, value + 1))}
        style={styles.qtyButton}
      >
        <Text style={styles.qtyButtonText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = themedStyles((() => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    backgroundColor: theme.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: theme.successSoft, borderColor: theme.success },
  dotActive: { backgroundColor: theme.cobalt, borderColor: theme.cobalt },
  dotText: { color: theme.muted, fontSize: 11 },
  dotTextActive: { color: theme.cobalt },
  label: { color: theme.muted, fontSize: 10, lineHeight: 13, flexShrink: 1 },
  labelActive: { color: theme.cobalt },
  qty: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: radius.sm,
    backgroundColor: theme.card,
  },
  qtyButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.surface,
  },
  qtyButtonText: { color: theme.ink, fontSize: 20 },
  qtyValue: { minWidth: 48, textAlign: 'center', color: theme.ink, fontSize: 16 },
})));
