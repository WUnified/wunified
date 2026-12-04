import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '../../../components/IconButton';
import { Colors } from '../../../constants/colors';
import { getTabBarContentClearance } from '../../../constants/tabBar';
import { useSession } from '../../auth';
import { CommunityBoardPostCard } from '../components/CommunityBoardPostCard';
import { CreateCommunityPostModal } from '../components/CreateCommunityPostModal';
import { HomeDashboardSections } from '../components/HomeDashboardSections';
import type { HomeDashboardNotification } from '../dashboard';
import { useHomeDashboard } from '../dashboard.hooks';
import { useCommunityPosts, useCreateCommunityPost } from '../hooks';
import type { CommunityPost } from '../types';
import { styles } from './HomeScreen.styles';

const plusIcon = require('../../../../assets/plus-icon.png') as ImageSourcePropType;
const bellIcon = require('../../../../assets/bell.png') as ImageSourcePropType;
const wunifiedLogo = require('../../../../assets/wunified-logo.png') as ImageSourcePropType;

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { posts, loading, loadingMore, hasMore, error, reload, loadMore } = useCommunityPosts();
  const createPost = useCreateCommunityPost();
  const { session } = useSession();
  // Hidden locally after a delete instead of reloading the feed, which would reset paging.
  const [deletedPostIds, setDeletedPostIds] = useState<string[]>([]);
  const visiblePosts = posts.filter((post) => !deletedPostIds.includes(post.id));
  const [composerVisible, setComposerVisible] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const dashboard = useHomeDashboard();
  const { reload: reloadDashboard } = dashboard;
  const router = useRouter();
  const focusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedBefore.current) void reloadDashboard();
      focusedBefore.current = true;
    }, [reloadDashboard]),
  );
  const hasUnread = dashboard.notifications.some((notification) => notification.unread);

  function openNotification(notification: HomeDashboardNotification) {
    setNotificationsVisible(false);
    if (notification.target.kind === 'chat') {
      router.push({
        pathname: '/conversation/[chatId]',
        params: { chatId: notification.target.chatId },
      });
    } else {
      router.push('/community');
    }
  }

  function refreshAll() {
    void reload();
    void dashboard.reload();
  }

  async function handleCreatePost(input: { title: string; body: string }) {
    const createdPost = await createPost.submit(input);
    if (!createdPost) return false;
    setComposerVisible(false);
    void reload();
    return true;
  }

  function renderEmptyState() {
    if (loading) {
      return (
        <View style={styles.stateContainer}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.stateMessage}>Loading the community board…</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.stateContainer}>
          <Text style={styles.stateMessage}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => void reload()}>
            <Text style={styles.actionText}>Try again</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateTitle}>The board is quiet for now</Text>
        <Text style={styles.stateMessage}>Start a conversation with the WSU community.</Text>
        <Pressable accessibilityRole="button" onPress={() => setComposerVisible(true)}>
          <Text style={styles.actionText}>Create a post</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <IconButton
          accessibilityLabel="Create a post"
          iconSource={plusIcon}
          onPress={() => setComposerVisible(true)}
        />
        <View style={styles.logoViewport}>
          <Image
            accessibilityLabel="WUnified"
            resizeMode="contain"
            source={wunifiedLogo}
            style={styles.logoImage}
          />
        </View>
        <Pressable
          accessibilityLabel="Open notifications"
          accessibilityRole="button"
          onPress={() => setNotificationsVisible(true)}
          style={({ pressed }) => [styles.notificationButton, pressed && styles.pressed]}
        >
          <Image resizeMode="contain" source={bellIcon} style={styles.notificationIcon} />
          {/* The dot means something is actually unread, not just that the bell exists. */}
          {hasUnread ? <View style={styles.notificationBadge} /> : null}
        </Pressable>
      </View>

      {error && posts.length > 0 ? (
        <View style={styles.feedError}>
          <Text style={styles.feedErrorText}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => void reload()}>
            <Text style={styles.actionText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.feedContent,
          { paddingBottom: getTabBarContentClearance(insets.bottom) },
        ]}
        data={visiblePosts}
        keyExtractor={(post) => post.id}
        onEndReached={() => {
          if (hasMore && !loadingMore) void loadMore();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            onRefresh={refreshAll}
            refreshing={loading && posts.length > 0}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <HomeDashboardSections
              error={dashboard.error}
              events={dashboard.events}
              loading={dashboard.loading}
              notifications={dashboard.notifications}
              notificationsVisible={notificationsVisible}
              onCloseNotifications={() => setNotificationsVisible(false)}
              onOpenNotifications={() => setNotificationsVisible(true)}
              onSelectNotification={openNotification}
              onSelectClub={(clubId) =>
                router.push({ pathname: '/clubs/[clubId]', params: { clubId } })
              }
              organizationActivity={dashboard.clubs}
            />
            <View style={styles.feedHeading}>
              <Text style={styles.feedTitle}>Community board</Text>
              <Text style={styles.feedSubtitle}>What’s happening around WSU</Text>
            </View>
          </View>
        }
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator color={Colors.primary} style={styles.loadingMore} />
          ) : undefined
        }
        renderItem={({ item }: { item: CommunityPost }) => (
          <CommunityBoardPostCard
            currentUserId={session?.user.id ?? null}
            onDeleted={(postId) => setDeletedPostIds((current) => [...current, postId])}
            onOpen={() => router.push({ pathname: '/posts/[postId]', params: { postId: item.id } })}
            post={item}
          />
        )}
      />

      <CreateCommunityPostModal
        error={createPost.error}
        onClose={() => setComposerVisible(false)}
        onSubmit={handleCreatePost}
        saving={createPost.saving}
        visible={composerVisible}
      />
    </SafeAreaView>
  );
}
