import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../theme-provider';
import { radius, spacing, THEMES, THEME_IDS, themedStyles, type ThemeId } from '../theme';

/**
 * Theme switcher — the three palettes, selectable at runtime.
 *
 * Segmented control, not a glass sheet: the selected segment is a solid brand
 * fill, the unselected segments are the surface colour, and the text on each is
 * the token built for that ground.
 */
export function ThemeSwitcher({ rtl = false }: { rtl?: boolean }) {
  const { themeId, tokens, setThemeId } = useTheme();

  return (
    <View style={[styles.group, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {THEME_IDS.map((id) => {
        const selected = id === themeId;
        const preset = THEMES[id];
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => setThemeId(id as ThemeId)}
            style={[
              styles.segment,
              selected ? { backgroundColor: tokens.brandPrimary } : { backgroundColor: tokens.surface },
            ]}
          >
            <View style={styles.chipRow}>
              <View style={[styles.chip, { backgroundColor: preset.background }]} />
              <View style={[styles.chip, { backgroundColor: preset.brandPrimary }]} />
              <View style={[styles.chip, { backgroundColor: preset.headerBackground }]} />
            </View>
            <Text
              style={[
                styles.label,
                { color: selected ? tokens.textOnAccent : tokens.textPrimary },
              ]}
            >
              {preset.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themedStyles((t) => ({
  group: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  segment: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 3,
  },
  chip: {
    width: 14,
    height: 14,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: t.border,
  },
  label: {
    fontSize: 12,
  },
}));
