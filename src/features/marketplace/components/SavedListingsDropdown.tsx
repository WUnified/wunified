import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import type { MarketplaceCardListing } from './MarketplaceListingCard';
import { Colors } from '../../../constants/colors';
import { Fonts } from '../../../constants/typography';

type SavedListingsDropdownProps = {
  listings: MarketplaceCardListing[];
  loading: boolean;
  onClose: () => void;
  onSelectListing: (listingId: string) => void;
};

const MAX_WIDTH = 340;
const SCREEN_MARGIN = 16;
// Sits just below the marketplace toolbar (top padding 50 + 44px controls).
const TOP_OFFSET = 100;

export function SavedListingsDropdown(props: SavedListingsDropdownProps) {
  const { width } = useWindowDimensions();
  const dropdownWidth = Math.min(MAX_WIDTH, width - SCREEN_MARGIN * 2);

  return (
    <>
      <Pressable
        accessibilityLabel="Close saved listings"
        onPress={props.onClose}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.dropdown, { width: dropdownWidth }]}>
        <Text style={styles.title}>Saved</Text>
        {props.loading ? (
          <View style={styles.status}>
            <ActivityIndicator color={Colors.primary} />
            <Text style={styles.statusText}>Loading listings…</Text>
          </View>
        ) : props.listings.length === 0 ? (
          <Text style={styles.statusText}>
            No saved listings yet. Tap the heart on a listing to save it.
          </Text>
        ) : (
          props.listings.map((listing) => (
            <Pressable
              accessibilityLabel={`View ${listing.title}`}
              accessibilityRole="button"
              key={listing.id}
              onPress={() => props.onSelectListing(listing.id)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              {listing.images[0] ? (
                <Image source={{ uri: listing.images[0] }} style={styles.image} />
              ) : (
                <View style={styles.image} />
              )}
              <Text numberOfLines={2} style={styles.rowTitle}>
                {listing.title}
              </Text>
              <Text style={styles.rowPrice}>${listing.price}</Text>
            </Pressable>
          ))
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  dropdown: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    elevation: 8,
    gap: 8,
    maxHeight: 360,
    padding: 12,
    position: 'absolute',
    right: SCREEN_MARGIN,
    top: TOP_OFFSET,
  },
  title: {
    color: Colors.primary,
    fontFamily: Fonts.semiBold,
    fontSize: 16,
  },
  status: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  statusText: {
    color: Colors.textMuted,
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  pressed: {
    opacity: 0.7,
  },
  image: {
    backgroundColor: Colors.border,
    borderRadius: 8,
    height: 48,
    width: 48,
  },
  rowTitle: {
    color: Colors.text,
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  rowPrice: {
    color: Colors.primary,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
});
