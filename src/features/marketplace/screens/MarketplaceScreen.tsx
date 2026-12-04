import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '../../../components/IconButton';
import { Colors } from '../../../constants/colors';
import { getTabBarContentClearance } from '../../../constants/tabBar';
import { Fonts, Typography } from '../../../constants/typography';
import type { ImageUploadProgress } from '../../../lib/db';
import { CreateListingForm } from '../components/CreateListingForm';
import { MarketplaceListingCard } from '../components/MarketplaceListingCard';
import { PriceRangeFilter } from '../components/PriceRangeFilter';
import { SavedListingsDropdown } from '../components/SavedListingsDropdown';
import { useCreateMarketplaceListing, useMarketplaceListings } from '../hooks';
import { getMarketplaceCategoryLabel, toMarketplaceCardListing } from '../presentation';
import { NO_PRICE_RANGE, formatPriceRange, hasPriceRange, isInPriceRange } from '../priceFilter';
import type { PriceRange } from '../priceFilter';
import { rankRecommended } from '../ranking';
import { queryTerms, rankSearchResults, searchListings } from '../search';
import { MARKETPLACE_CATEGORIES } from '../types';
import type { CreateMarketplaceListingInput, MarketplaceCategory } from '../types';

type CategoryFilter = 'All' | MarketplaceCategory;
type SortMode = 'Recommended' | 'Price: low to high';
const CATEGORIES: CategoryFilter[] = ['All', ...MARKETPLACE_CATEGORIES];
const SORT_MODES: SortMode[] = ['Recommended', 'Price: low to high'];

export function MarketplaceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { listings, loading, error, reload, refresh, refreshing, refreshError } =
    useMarketplaceListings();
  const {
    saving: isCreatingListing,
    error: createListingError,
    submit: submitListing,
    clearError: clearCreateListingError,
  } = useCreateMarketplaceListing();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [sortMode, setSortMode] = useState<SortMode>('Recommended');
  const [priceRange, setPriceRange] = useState<PriceRange>(NO_PRICE_RANGE);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isSavedOpen, setIsSavedOpen] = useState(false);
  const [isCreateListingOpen, setIsCreateListingOpen] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  // Listings open as their own screen (app/listings/[listingId]) so Back returns to the
  // same spot in the grid.
  function openListing(listingId: string) {
    router.push({ pathname: '/listings/[listingId]', params: { listingId } });
  }

  const now = new Date();
  const isSearching = queryTerms(searchQuery).length > 0;
  const searchResults = searchListings(
    listings.filter(
      (listing) =>
        (activeCategory === 'All' || listing.category === activeCategory) &&
        isInPriceRange(listing.price, priceRange),
    ),
    searchQuery,
  );
  const matchingListings = searchResults.map((result) => result.listing);

  // While searching, relevance decides the Recommended order; otherwise the
  // ranking from ranking.ts does.
  const visibleListings =
    sortMode === 'Recommended'
      ? isSearching
        ? rankSearchResults(searchResults, now)
        : rankRecommended(matchingListings, now)
      : [...matchingListings].sort((first, second) => first.price - second.price);
  const recentlyListed = [...matchingListings]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .slice(0, 3);
  // While just browsing, the grid skips what the Recently listed row already shows, so
  // the first screen never repeats an item. Searching, filtering or sorting shows the
  // full result set, because there the grid is the answer.
  const isBrowsing = !isSearching && activeCategory === 'All' && sortMode === 'Recommended';
  const recentIds = new Set(recentlyListed.map((listing) => listing.id));
  const gridListings = isBrowsing
    ? visibleListings.filter((listing) => !recentIds.has(listing.id))
    : visibleListings;

  const toggleFavorite = (listingId: string) => {
    setFavoriteIds((currentIds) =>
      currentIds.includes(listingId)
        ? currentIds.filter((currentId) => currentId !== listingId)
        : [...currentIds, listingId],
    );
  };

  const openCreateListingForm = () => {
    clearCreateListingError();
    setIsCreateListingOpen(true);
  };

  const closeCreateListingForm = () => {
    if (!isCreatingListing) {
      setIsCreateListingOpen(false);
    }
  };

  const handleCreateListing = async (
    input: CreateMarketplaceListingInput,
    onImageUploadProgress?: (progress: ImageUploadProgress) => void,
  ) => {
    const createdListing = await submitListing(input, onImageUploadProgress);
    if (!createdListing) {
      return false;
    }

    await reload();
    setIsCreateListingOpen(false);
    return true;
  };

  // Favorites live only in this screen's state (nothing persists them), so Saved
  // lists those favorites that are among the loaded listings.
  const savedListings = listings.filter((listing) => favoriteIds.includes(listing.id));

  const openSavedListing = (listingId: string) => {
    setIsSavedOpen(false);
    setSelectedListing(listings.find((listing) => listing.id === listingId) ?? null);
  };

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: getTabBarContentClearance(insets.bottom) },
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[Colors.primary]}
            onRefresh={() => void refresh()}
            refreshing={refreshing}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {refreshError ? (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {refreshError}
          </Text>
        ) : null}
        <View style={styles.toolbar}>
          <IconButton
            accessibilityLabel="Create listing"
            onPress={openCreateListingForm}
            iconSource={require('../../../../assets/plus-icon.png') as ImageSourcePropType}
          />

          <View style={styles.searchField}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              accessibilityLabel="Search listings"
              onChangeText={setSearchQuery}
              placeholder="Search listings..."
              placeholderTextColor={Colors.textMuted}
              returnKeyType="search"
              style={styles.searchInput}
              value={searchQuery}
            />
          </View>

          {/* Its own button, so the header's last button stays free for My listings. */}
          <Pressable
            accessibilityLabel="Saved listings"
            accessibilityRole="button"
            accessibilityState={{ expanded: isSavedOpen }}
            onPress={() => setIsSavedOpen((isOpen) => !isOpen)}
            style={({ pressed }) => [styles.savedButton, pressed && styles.savedButtonPressed]}
          >
            <Text style={styles.savedIcon}>{favoriteIds.length > 0 ? '♥' : '♡'}</Text>
          </Pressable>

          <IconButton
            accessibilityLabel="My listings"
            onPress={() => router.push('/listings/mine')}
            iconSource={
              require('../../../../assets/shopping-basket-icon.png') as ImageSourcePropType
            }
          />
        </View>

        <View style={styles.categoryRow}>
          <IconButton
            accessibilityLabel="Sort listings"
            onPress={() => setIsSortOpen(true)}
            iconSource={require('../../../../assets/filter-icon.png') as ImageSourcePropType}
          />

          <ScrollView
            contentContainerStyle={styles.categoryContent}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
          >
            {CATEGORIES.map((category) => {
              const isActive = category === activeCategory;

              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  key={category}
                  onPress={() => setActiveCategory(category)}
                  style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryLabel, isActive && styles.categoryLabelActive]}>
                    {category === 'All' ? 'All' : getMarketplaceCategoryLabel(category)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {hasPriceRange(priceRange) ? (
          <Pressable
            accessibilityLabel={`Clear price filter, ${formatPriceRange(priceRange)}`}
            accessibilityRole="button"
            onPress={() => setPriceRange(NO_PRICE_RANGE)}
            style={[styles.categoryChip, styles.categoryChipActive, styles.priceChip]}
          >
            <Text style={[styles.categoryLabel, styles.categoryLabelActive]}>
              {formatPriceRange(priceRange)} ✕
            </Text>
          </Pressable>
        ) : null}

        {loading ? (
          <View style={styles.statusState}>
            <ActivityIndicator color={Colors.primary} />
            <Text style={styles.statusText}>Loading listings…</Text>
          </View>
        ) : error ? (
          <View style={styles.statusState}>
            <Text accessibilityRole="alert" style={styles.errorText}>
              {error}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void reload()}
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
            >
              <Text style={styles.retryLabel}>Try again</Text>
            </Pressable>
          </View>
        ) : visibleListings.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No listings found</Text>
            <Text style={styles.emptyDescription}>
              {listings.length === 0
                ? 'Be the first to post a listing.'
                : 'Try another search or choose a different category.'}
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.trendingSectionTitle}>Recently listed</Text>
              <Text style={styles.sectionAside}>Latest from campus</Text>
            </View>

            <ScrollView
              contentContainerStyle={styles.trendingContent}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.trendingScroll}
            >
              {recentlyListed.map((listing) => (
                <MarketplaceListingCard
                  isFavorite={favoriteIds.includes(listing.id)}
                  key={listing.id}
                  listing={toMarketplaceCardListing(listing)}
                  onPress={() => openListing(listing.id)}
                  onToggleFavorite={() => toggleFavorite(listing.id)}
                  variant="trending"
                />
              ))}
            </ScrollView>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {isBrowsing ? 'More listings' : 'All listings'}
              </Text>
              <Text style={styles.sectionAside}>{visibleListings.length} listings</Text>
            </View>

            <View style={styles.listingGrid}>
              {gridListings.map((listing) => (
                //TODO: refactor so that the entire catalog is NOT loaded and mounted into scroll view
                <MarketplaceListingCard
                  isFavorite={favoriteIds.includes(listing.id)}
                  key={listing.id}
                  listing={toMarketplaceCardListing(listing)}
                  onPress={() => openListing(listing.id)}
                  onToggleFavorite={() => toggleFavorite(listing.id)}
                  variant="grid"
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {isSavedOpen ? (
        <SavedListingsDropdown
          listings={savedListings.map(toMarketplaceCardListing)}
          loading={loading}
          onClose={() => setIsSavedOpen(false)}
          onSelectListing={openSavedListing}
        />
      ) : null}

      <Modal
        animationType="fade"
        onRequestClose={() => setIsSortOpen(false)}
        transparent
        visible={isSortOpen}
      >
        <Pressable onPress={() => setIsSortOpen(false)} style={styles.modalBackdrop}>
          <Pressable onPress={(event) => event.stopPropagation()} style={styles.sortSheet}>
            <Text style={styles.sheetTitle}>Sort and filter</Text>
            {SORT_MODES.map((mode) => {
              const isSelected = sortMode === mode;

              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  key={mode}
                  onPress={() => {
                    setSortMode(mode);
                    setIsSortOpen(false);
                  }}
                  style={styles.sortOption}
                >
                  <Text
                    style={[styles.sortOptionLabel, isSelected && styles.sortOptionLabelActive]}
                  >
                    {mode}
                  </Text>
                  <Text style={styles.sortCheck}>{isSelected ? '✓' : ''}</Text>
                </Pressable>
              );
            })}
            <PriceRangeFilter
              onApply={(range) => {
                setPriceRange(range);
                setIsSortOpen(false);
              }}
              range={priceRange}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        animationType="slide"
        onRequestClose={closeCreateListingForm}
        transparent
        visible={isCreateListingOpen}
      >
        {isCreateListingOpen ? (
          <Pressable onPress={closeCreateListingForm} style={styles.modalBackdrop}>
            <Pressable onPress={(event) => event.stopPropagation()} style={styles.createSheet}>
              <CreateListingForm
                comparableListings={listings}
                error={createListingError}
                onCancel={closeCreateListingForm}
                onSubmit={handleCreateListing}
                saving={isCreatingListing}
              />
            </Pressable>
          </Pressable>
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  // Same size as IconButton, with the listing cards' heart glyph.
  savedButton: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  savedButtonPressed: {
    opacity: 0.8,
  },
  savedIcon: {
    color: Colors.primary,
    fontSize: 22,
    lineHeight: 26,
  },
  page: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 50,
  },
  toolbar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  searchField: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 24,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    height: 44,
    paddingHorizontal: 13,
  },
  searchIcon: {
    color: Colors.textMuted,
    fontFamily: Fonts.body,
    fontSize: 24,
    lineHeight: 28,
    marginRight: 8,
  },
  searchInput: {
    color: Colors.text,
    fontFamily: Fonts.body,
    flex: 1,
    fontSize: 14,
    minWidth: 0,
    padding: 0,
  },
  categoryScroll: {
    flex: 1,
  },
  categoryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    marginBottom: 22,
  },
  categoryContent: {
    gap: 8,
  },
  categoryChip: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  // Sits just under the category row, which already ends with a 22px bottom margin.
  priceChip: {
    alignSelf: 'flex-start',
    marginBottom: 18,
    marginTop: -10,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
  },
  categoryLabel: {
    ...Typography.label,
    color: Colors.text,
  },
  categoryLabelActive: {
    color: Colors.onPrimary,
  },
  sectionHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: Colors.primary,
    fontFamily: Fonts.semiBold,
    fontSize: 18,
  },
  trendingSectionTitle: {
    color: Colors.primary,
    fontFamily: Fonts.semiBold,
    fontSize: 18,
  },
  sectionAside: {
    color: Colors.textMuted,
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  trendingScroll: {
    flexGrow: 0,
    marginBottom: 24,
    marginHorizontal: -16,
  },
  trendingContent: {
    gap: 12,
    paddingHorizontal: 16,
  },
  listingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  sellerAvatar: {
    alignItems: 'center',
    backgroundColor: Colors.border,
    borderColor: Colors.textMuted,
    borderRadius: 11,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  sellerInitials: {
    color: Colors.text,
    fontFamily: Fonts.bold,
    fontSize: 8,
  },
  emptyState: {
    alignItems: 'center',
    borderColor: Colors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  emptyTitle: {
    color: Colors.text,
    fontFamily: Fonts.heading,
    fontSize: 16,
  },
  emptyDescription: {
    ...Typography.body,
    color: Colors.textDim,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    textAlign: 'center',
  },
  modalBackdrop: {
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  sortSheet: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    paddingBottom: 28,
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  sheetTitle: {
    color: Colors.text,
    fontFamily: Fonts.heading,
    fontSize: 18,
    marginBottom: 12,
  },
  sortOption: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  sortOptionLabel: {
    color: Colors.textDim,
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  sortOptionLabelActive: {
    color: Colors.primary,
    fontFamily: Fonts.semiBold,
  },
  sortCheck: {
    color: Colors.primary,
    fontFamily: Fonts.bold,
    fontSize: 18,
  },
  createSheet: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    maxHeight: '92%',
  },
  statusState: {
    alignItems: 'center',
    borderColor: Colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    marginTop: 6,
    padding: 24,
  },
  statusText: {
    color: Colors.textDim,
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  errorText: {
    color: Colors.danger,
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 18,
  },
  retryLabel: {
    color: Colors.onPrimary,
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  pressed: {
    opacity: 0.8,
  },
});
