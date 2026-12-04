import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, Radius } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';
import { NO_PRICE_RANGE, parsePriceRange } from '../priceFilter';
import type { PriceRange } from '../priceFilter';

type Props = {
  range: PriceRange;
  onApply: (range: PriceRange) => void;
};

function toText(value: number | null): string {
  return value === null ? '' : String(value);
}

export function PriceRangeFilter({ range, onApply }: Props) {
  const [minText, setMinText] = useState(toText(range.min));
  const [maxText, setMaxText] = useState(toText(range.max));
  const [error, setError] = useState<string | null>(null);

  function apply() {
    const parsed = parsePriceRange(minText, maxText);
    if (parsed.error !== null) {
      setError(parsed.error);
      return;
    }
    setError(null);
    onApply(parsed.range);
  }

  function clear() {
    setMinText('');
    setMaxText('');
    setError(null);
    onApply(NO_PRICE_RANGE);
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Price range</Text>
      <View style={styles.inputs}>
        <TextInput
          accessibilityLabel="Minimum price"
          inputMode="decimal"
          onChangeText={setMinText}
          placeholder="Min $"
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
          value={minText}
        />
        <Text style={styles.dash}>–</Text>
        <TextInput
          accessibilityLabel="Maximum price"
          inputMode="decimal"
          onChangeText={setMaxText}
          placeholder="Max $"
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
          value={maxText}
        />
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityLabel="Apply price range"
          accessibilityRole="button"
          onPress={apply}
          style={({ pressed }) => [styles.applyButton, pressed && styles.pressed]}
        >
          <Text style={styles.applyLabel}>Apply</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Clear price range"
          accessibilityRole="button"
          onPress={clear}
          style={({ pressed }) => [styles.clearButton, pressed && styles.pressed]}
        >
          <Text style={styles.clearLabel}>Clear</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  applyButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    flex: 1,
    justifyContent: 'center',
    minHeight: 40,
  },
  applyLabel: {
    ...Typography.label,
    color: Colors.onPrimary,
  },
  clearButton: {
    alignItems: 'center',
    borderColor: Colors.border,
    borderRadius: Radius.full,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 40,
  },
  clearLabel: {
    ...Typography.label,
    color: Colors.text,
  },
  dash: {
    ...Typography.body,
    color: Colors.textDim,
  },
  error: {
    ...Typography.caption,
    color: Colors.danger,
    marginTop: 8,
  },
  heading: {
    ...Typography.label,
    color: Colors.textDim,
    marginBottom: 8,
  },
  input: {
    ...Typography.body,
    backgroundColor: Colors.subtle,
    borderRadius: Radius.md,
    color: Colors.text,
    // flexBasis/minWidth 0 let both boxes shrink evenly; on web a text input otherwise
    // keeps its intrinsic width and pushes the second box past the sheet's edge.
    flex: 1,
    flexBasis: 0,
    minHeight: 44,
    minWidth: 0,
    paddingHorizontal: 12,
  },
  inputs: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  pressed: {
    opacity: 0.8,
  },
  section: {
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 12,
    paddingTop: 12,
  },
});
