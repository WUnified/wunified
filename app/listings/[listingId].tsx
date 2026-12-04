import { useLocalSearchParams } from 'expo-router';

import { ListingDetailScreen } from '../../src/features/marketplace';

export default function ListingRoute() {
  const { listingId } = useLocalSearchParams<{ listingId: string }>();
  return <ListingDetailScreen listingId={listingId} />;
}
