import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { theme, radius, spacing, typography, themedStyles } from '../theme';
import { rtlRow } from './ui';
import type { CatalogProduct } from '../api/hovin';

export function SearchBar({
  value,
  onChangeText,
  placeholder,
  rtl,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  rtl: boolean;
}) {
  return (
    <View style={styles.searchWrap}>
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        style={[styles.searchInput, { textAlign: rtl ? 'right' : 'left' }]}
      />
      <View style={styles.searchIcon}>
        <Text style={styles.searchIconText}>⌕</Text>
      </View>
    </View>
  );
}

export function CategoryChips({
  categories,
  selected,
  onSelect,
  rtl,
}: {
  categories: string[];
  selected: string | null;
  onSelect: (category: string | null) => void;
  rtl: boolean;
}) {
  return (
    <View style={[styles.chipRow, rtlRow(rtl)]}>
      <Chip label={rtl ? 'الكل' : 'All'} active={selected === null} onPress={() => onSelect(null)} />
      {categories.map((category) => (
        <Chip key={category} label={category} active={selected === category} onPress={() => onSelect(category)} />
      ))}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function CatalogCard({
  product,
  onPress,
  rtl,
}: {
  product: CatalogProduct;
  onPress: () => void;
  rtl: boolean;
}) {
  const image = product.images?.[0];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={product.name}
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.imageFrame}>
        {image ? (
          <Image source={{ uri: image }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.imageFallback}>
            <Text style={styles.imageFallbackText}>HOVIN</Text>
          </View>
        )}
        {product.requestForQuote ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{rtl ? 'مطلوب عرض سعر' : 'RFQ'}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.cardCopy}>
        <Text style={styles.cardName} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.cardMeta} numberOfLines={1}>
          {[product.packSize ?? product.unitOfMeasure, product.category].filter(Boolean).join(' · ')}
        </Text>
        <View style={[styles.statusRow, rtlRow(rtl)]}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>{rtl ? 'مؤكد' : 'Confirmed'}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = themedStyles((() => ({
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  searchInput: { flex: 1, minHeight: 46, color: theme.ink, fontSize: 15 },
  searchIcon: { paddingLeft: spacing.sm },
  searchIconText: { color: theme.muted, fontSize: 20 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    backgroundColor: theme.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: theme.cobaltSoft, borderColor: theme.cobalt },
  chipText: { color: theme.ink, fontSize: 12 },
  chipTextActive: { color: theme.cobalt },
  card: {
    flex: 1,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    minWidth: 150,
  },
  imageFrame: { aspectRatio: 1.2, backgroundColor: theme.surface, position: 'relative' },
  image: { width: '100%', height: '100%' },
  imageFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imageFallbackText: { color: theme.muted, fontSize: 11, letterSpacing: 1.5 },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: theme.card,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { color: theme.cobalt, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase' },
  cardCopy: { padding: spacing.md, gap: 4 },
  cardName: { color: theme.ink, fontSize: 14, lineHeight: 19 },
  cardMeta: { color: theme.muted, fontSize: 11, lineHeight: 15 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.success },
  statusText: { color: theme.success, fontSize: 10, letterSpacing: 0.4 },
})));
