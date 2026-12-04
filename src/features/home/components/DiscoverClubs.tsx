import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { styles } from './HomeDashboardSections.styles';
import { Colors } from '../../../constants/colors';
import { useClubs } from '../../clubs';
import { ClubCard } from '../../clubs/components/ClubControls';

export function DiscoverClubs() {
  const router = useRouter();
  const clubs = useClubs({ pageSize: 8 });
  const { reload } = clubs;
  const focusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedBefore.current) void reload();
      focusedBefore.current = true;
    }, [reload]),
  );

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Discover clubs</Text>
        <Pressable
          accessibilityLabel="View all clubs"
          accessibilityRole="button"
          onPress={() => router.push('/clubs')}
        >
          <Text style={styles.sectionAction}>View all</Text>
        </Pressable>
      </View>
      {clubs.loading ? (
        <ActivityIndicator accessibilityLabel="Loading clubs" color={Colors.primary} />
      ) : null}
      {clubs.error ? (
        <>
          <Text accessibilityRole="alert" style={styles.errorMessage}>
            {clubs.error}
          </Text>
          <Pressable accessibilityRole="button" onPress={() => void clubs.reload()}>
            <Text style={styles.sectionAction}>Retry clubs</Text>
          </Pressable>
        </>
      ) : null}
      {!clubs.loading && !clubs.error && clubs.items.length === 0 ? (
        <Text style={styles.emptyMessage}>No clubs to discover yet.</Text>
      ) : null}
      <ScrollView
        contentContainerStyle={styles.horizontalCards}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {clubs.items.map((club) => (
          <View key={club.id} style={{ width: 208 }}>
            <ClubCard
              club={club}
              onPress={() =>
                router.push({ pathname: '/clubs/[clubId]', params: { clubId: club.id } })
              }
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
