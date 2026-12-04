import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { styles } from './ListingDetailScreen.styles';
import { IconButton } from '../../../components/IconButton';
import { Colors } from '../../../constants/colors';
import { formatPrice } from '../../../lib/formatPrice';
import { useSession } from '../../auth';
import { useCreateMarketplaceChat } from '../../chat';
import { ListingPhotoGallery } from '../components/ListingPhotoGallery';
import { useListing } from '../listingDetail.hooks';
import {
  getListingImageUrls,
  getMarketplaceCategoryLabel,
  toMarketplaceCardListing,
} from '../presentation';

const backIcon = require('../../../../assets/back-icon.png') as ImageSourcePropType;

function postedOn(iso: string): string {
  return `Listed ${new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

// A full screen for one listing (like other marketplaces) instead of a sheet over the
// grid: it has room for every photo and the description, and Back returns to the
// exact scroll position in the grid.
export function ListingDetailScreen({ listingId }: { listingId: string }) {
  const router = useRouter();
  const { session } = useSession();
  const { listing, loading, error, reload } = useListing(listingId);
  const chat = useCreateMarketplaceChat();
  const isOwnListing = listing !== null && listing.sellerId === session?.user.id;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  // Reuses the buyer's existing chat for this listing if there is one.
  async function messageSeller() {
    const conversation = await chat.submit({ listingId });
    if (conversation) {
      router.push({ pathname: '/conversation/[chatId]', params: { chatId: conversation.id } });
    }
  }

  const header = (
    <View style={styles.header}>
      <IconButton accessibilityLabel="Back" iconSource={backIcon} onPress={goBack} />
      <Text accessibilityRole="header" numberOfLines={1} style={styles.headerTitle}>
        {listing?.title ?? 'Listing'}
      </Text>
    </View>
  );

  if (loading || error || !listing) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
        {header}
        <View style={styles.centered}>
          {loading ? (
            <ActivityIndicator accessibilityLabel="Loading listing" color={Colors.primary} />
          ) : error ? (
            <>
              <Text accessibilityRole="alert" style={styles.errorText}>
                {error}
              </Text>
              <Pressable accessibilityRole="button" onPress={reload} style={styles.retryButton}>
                <Text style={styles.retryLabel}>Try again</Text>
              </Pressable>
            </>
          ) : (
            <Text style={styles.emptyTitle}>This listing is no longer available.</Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const card = toMarketplaceCardListing(listing);
  const isActive = listing.status === 'active';

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      {header}
      <ScrollView>
        <ListingPhotoGallery
          images={getListingImageUrls(listing.images)}
          key={listing.id}
          listingTitle={listing.title}
        />
        <View style={styles.content}>
          <Text style={styles.category}>
            {getMarketplaceCategoryLabel(listing.category).toUpperCase()}
          </Text>
          <Text style={styles.title}>{listing.title}</Text>
          <Text style={styles.price}>{formatPrice(listing.price)}</Text>
          <Text style={styles.posted}>{postedOn(listing.createdAt)}</Text>
          {!isActive ? (
            <View style={styles.soldBadge}>
              <Text style={styles.soldLabel}>{listing.status === 'sold' ? 'Sold' : 'Removed'}</Text>
            </View>
          ) : null}
          {listing.condition ? (
            <Text style={styles.condition}>Condition: {listing.condition}</Text>
          ) : null}
          <Text style={styles.description}>{listing.description}</Text>
          <View style={styles.sellerRow}>
            <View style={styles.sellerAvatar}>
              <Text style={styles.sellerInitials}>{card.sellerInitials}</Text>
            </View>
            <View>
              <Text style={styles.sellerLabel}>Seller</Text>
              <Text style={styles.sellerName}>{card.seller}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {isOwnListing ? (
          <>
            <Text style={styles.ownNote}>This is your listing.</Text>
            <Pressable accessibilityRole="link" onPress={() => router.push('/listings/mine')}>
              <Text style={styles.ownLink}>Manage it in My listings</Text>
            </Pressable>
          </>
        ) : isActive ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: chat.saving, busy: chat.saving }}
            disabled={chat.saving}
            onPress={() => void messageSeller()}
            style={({ pressed }) => [styles.messageButton, pressed && styles.pressed]}
          >
            <Text style={styles.messageButtonLabel}>
              {chat.saving ? 'Opening chat…' : 'Message seller'}
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.ownNote}>This item is no longer for sale.</Text>
        )}
        {chat.error ? (
          <Text accessibilityRole="alert" style={styles.messageError}>
            {chat.error}
          </Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
