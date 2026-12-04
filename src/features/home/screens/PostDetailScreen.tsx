import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '../../../components/ScreenHeader';
import { Colors, Radius } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';
import { useSession } from '../../auth';
import { CommunityBoardPostCard } from '../components/CommunityBoardPostCard';
import { useCommunityPost } from '../post.hooks';

// One board post with its comments open, as its own screen. The card is the same one
// the feed uses, so delete, comment and reply behave identically in both places.
export function PostDetailScreen({ postId }: { postId: string }) {
  const router = useRouter();
  const { session } = useSession();
  const { post, loading, error, reload } = useCommunityPost(postId);

  function leaveAfterDelete() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <ScreenHeader title="Post" />
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator accessibilityLabel="Loading post" color={Colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error}
          </Text>
          <Pressable accessibilityRole="button" onPress={reload} style={styles.retryButton}>
            <Text style={styles.retryLabel}>Try again</Text>
          </Pressable>
        </View>
      ) : post ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <CommunityBoardPostCard
            currentUserId={session?.user.id ?? null}
            expanded
            onDeleted={leaveAfterDelete}
            post={post}
          />
        </ScrollView>
      ) : (
        <View style={styles.centered}>
          <Text style={styles.emptyTitle}>This post was deleted.</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  centered: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyTitle: {
    ...Typography.cardTitle,
    color: Colors.text,
    textAlign: 'center',
  },
  errorText: {
    ...Typography.body,
    color: Colors.danger,
    textAlign: 'center',
  },
  retryButton: {
    borderColor: Colors.border,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryLabel: {
    ...Typography.label,
    color: Colors.text,
  },
  screen: {
    backgroundColor: Colors.background,
    flex: 1,
  },
});
