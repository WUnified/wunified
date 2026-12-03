import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';
import { getFirstListingImage } from '../presentation';
import type { MarketplaceListing } from '../types';

type Props = {
  listing: MarketplaceListing;
  disabled: boolean;
  onMarkSold: () => void;
  onRemove: () => void;
};

const STATUS_LABELS: Record<MarketplaceListing['status'], string> = {
  active: 'Active',
  reserved: 'Reserved',
  sold: 'Sold',
  archived: 'Removed',
};

export function MyListingRow({ listing, disabled, onMarkSold, onRemove }: Props) {
  const imageUri = getFirstListingImage(listing.images);
  // A sold listing can still be removed, but selling it twice makes no sense.
  const canMarkSold = listing.status === 'active' || listing.status === 'reserved';

  return (
    <View style={styles.row}>
      {imageUri ? (
        <Image accessibilityIgnoresInvertColors source={{ uri: imageUri }} style={styles.photo} />
      ) : (
        <View style={[styles.photo, styles.photoPlaceholder]} />
      )}
      <View style={styles.details}>
        <Text numberOfLines={2} style={styles.title}>
          {listing.title}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.price}>${listing.price}</Text>
          <Text style={[styles.badge, listing.status === 'sold' && styles.badgeSold]}>
            {STATUS_LABELS[listing.status]}
          </Text>
        </View>
        <View style={styles.actions}>
          {canMarkSold ? (
            <Pressable
              accessibilityLabel={`Mark ${listing.title} as sold`}
              accessibilityRole="button"
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={onMarkSold}
              style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}
            >
              <Text style={styles.primaryLabel}>Mark sold</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityLabel={`Remove ${listing.title}`}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onRemove}
            style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryLabel}>Remove</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  badge: {
    ...Typography.badge,
    backgroundColor: Colors.subtle,
    borderRadius: Radius.full,
    color: Colors.text,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeSold: {
    backgroundColor: Colors.primary,
    color: Colors.onPrimary,
  },
  details: {
    flex: 1,
  },
  meta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  photo: {
    borderRadius: Radius.md,
    height: 88,
    width: 88,
  },
  photoPlaceholder: {
    backgroundColor: Colors.subtle,
  },
  pressed: {
    opacity: 0.8,
  },
  price: {
    ...Typography.bodyStrong,
    color: Colors.primary,
  },
  primaryAction: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 16,
  },
  primaryLabel: {
    ...Typography.label,
    color: Colors.onPrimary,
  },
  row: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 16,
    marginVertical: 6,
    padding: 12,
  },
  secondaryAction: {
    alignItems: 'center',
    borderColor: Colors.border,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 16,
  },
  secondaryLabel: {
    ...Typography.label,
    color: Colors.text,
  },
  title: {
    ...Typography.cardTitle,
    color: Colors.text,
  },
});
