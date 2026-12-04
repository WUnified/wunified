import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '../../../constants/colors';
import { ClubButton, ClubCard, ClubHeader } from '../components/ClubControls';
import { clubStyles as styles } from '../components/clubStyles';
import { useClubs } from '../hooks';

export function ClubsScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const clubs = useClubs({ query });
  const { reload } = clubs;
  const focusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedBefore.current) void reload();
      focusedBefore.current = true;
    }, [reload]),
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <ClubHeader title="Discover clubs" />
      <FlatList
        contentContainerStyle={styles.content}
        data={clubs.items}
        keyExtractor={(club) => club.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.content}>
            <TextInput
              accessibilityLabel="Search clubs"
              maxLength={100}
              onChangeText={setQuery}
              placeholder="Search clubs"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
              value={query}
            />
            <ClubButton label="Create club" onPress={() => router.push('/clubs/create')} />
            {clubs.error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {clubs.error}
              </Text>
            ) : null}
            {clubs.error ? (
              <ClubButton label="Try again" onPress={() => void clubs.reload()} secondary />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          clubs.loading ? (
            <ActivityIndicator accessibilityLabel="Loading clubs" color={Colors.primary} />
          ) : !clubs.error ? (
            <Text style={styles.muted}>No clubs found.</Text>
          ) : undefined
        }
        ListFooterComponent={
          clubs.hasMore ? (
            <ClubButton
              disabled={clubs.loadingMore}
              label={clubs.loadingMore ? 'Loading…' : 'Load more clubs'}
              onPress={() => void clubs.loadMore()}
              secondary
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <ClubCard
            club={item}
            onPress={() =>
              router.push({ pathname: '/clubs/[clubId]', params: { clubId: item.id } })
            }
          />
        )}
      />
    </SafeAreaView>
  );
}
