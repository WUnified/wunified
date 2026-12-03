import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { styles } from './MyListingsScreen.styles';
import { IconButton } from '../../../components/IconButton';
import { Colors } from '../../../constants/colors';
import { MyListingRow } from '../components/MyListingRow';
import { useMyListings } from '../myListings.hooks';
import type { MarketplaceListing } from '../types';

const backIcon = require('../../../../assets/back-icon.png') as ImageSourcePropType;

// Where a seller closes out a listing once it has sold or they change their mind.
// "Remove" archives rather than deletes, so buyers' chats keep a "No longer listed" card.
export function MyListingsScreen() {
  const router = useRouter();
  const { listings, loading, error, reload, changeStatus, saving, actionError } = useMyListings();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  function confirmRemove(listing: MarketplaceListing) {
    Alert.alert('Remove listing?', `"${listing.title}" will no longer appear in the marketplace.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => void changeStatus(listing.id, 'archived'),
      },
    ]);
  }

  function renderEmpty() {
    if (loading) return <ActivityIndicator color={Colors.primary} style={styles.state} />;
    if (error) {
      return (
        <View style={styles.state}>
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error}
          </Text>
          <Pressable
            accessibilityLabel="Retry loading your listings"
            accessibilityRole="button"
            onPress={() => void reload()}
            style={styles.retryButton}
          >
            <Text style={styles.retryLabel}>Try again</Text>
          </Pressable>
        </View>
      );
    }
    return (
      <View style={styles.state}>
        <Text style={styles.emptyTitle}>No listings yet</Text>
        <Text style={styles.emptyBody}>
          Items you list in the marketplace show up here, so you can mark them sold or remove them.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <IconButton accessibilityLabel="Back" iconSource={backIcon} onPress={goBack} />
        <Text accessibilityRole="header" style={styles.title}>
          My listings
        </Text>
      </View>
      {actionError ? (
        <Text accessibilityRole="alert" style={styles.actionError}>
          {actionError}
        </Text>
      ) : null}
      <FlatList
        contentContainerStyle={styles.list}
        data={listings}
        keyExtractor={(listing) => listing.id}
        ListEmptyComponent={renderEmpty()}
        refreshControl={
          <RefreshControl
            onRefresh={() => void reload()}
            refreshing={loading && listings.length > 0}
            tintColor={Colors.primary}
          />
        }
        renderItem={({ item }) => (
          <MyListingRow
            disabled={saving}
            listing={item}
            onMarkSold={() => void changeStatus(item.id, 'sold')}
            onRemove={() => confirmRemove(item)}
          />
        )}
      />
    </SafeAreaView>
  );
}
