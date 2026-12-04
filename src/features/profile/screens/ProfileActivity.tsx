import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { styles as profileStyles } from './ProfileScreen.styles';
import { Colors } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';
import type { ProfileSummary } from '../../../lib/db';

// Real counts replace the old hard-coded "0 Connections / 0 Posts / 0 Saved", which
// pointed at features (follows, saved items) that don't exist.
export function ProfileStats({ summary }: { summary: ProfileSummary | null }) {
  const stats = [
    { label: 'Listings', count: summary?.listingCount },
    { label: 'Posts', count: summary?.postCount },
    { label: 'Clubs', count: summary?.clubCount },
  ];
  return (
    <View style={profileStyles.statsRow}>
      {stats.map(({ label, count }) => (
        <View
          accessibilityLabel={`${count ?? 'Loading'} ${label}`}
          key={label}
          style={profileStyles.stat}
        >
          <Text style={profileStyles.statCount}>{count ?? '–'}</Text>
          <Text style={profileStyles.statLabel}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function commentLabel(count: number): string {
  if (count === 0) return 'No comments yet';
  return count === 1 ? '1 comment' : `${count} comments`;
}

export function ProfileRecentPosts({
  summary,
  loading,
  error,
}: {
  summary: ProfileSummary | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading) {
    return (
      <View style={[profileStyles.card, profileStyles.emptyPostsCard]}>
        <ActivityIndicator accessibilityLabel="Loading your posts" color={Colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[profileStyles.card, profileStyles.emptyPostsCard]}>
        <Text accessibilityRole="alert" style={profileStyles.errorText}>
          {error}
        </Text>
      </View>
    );
  }

  if (!summary?.recentPosts.length) {
    return (
      <View style={[profileStyles.card, profileStyles.emptyPostsCard]}>
        <Text style={profileStyles.emptyPostsTitle}>No posts yet</Text>
        <Text style={profileStyles.emptyPostsBody}>
          Share something on the Home board and it will show up here.
        </Text>
      </View>
    );
  }

  return (
    <View style={[profileStyles.card, styles.list]}>
      {summary.recentPosts.map((post, index) => (
        <View key={post.id} style={[styles.post, index > 0 && styles.divider]}>
          <Text numberOfLines={1} style={styles.title}>
            {post.title}
          </Text>
          <Text numberOfLines={2} style={styles.body}>
            {post.body}
          </Text>
          <Text style={styles.meta}>
            {`${formatPostDate(post.createdAt)} · ${commentLabel(post.commentCount)}`}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    ...Typography.body,
    color: Colors.textDim,
    marginTop: 4,
  },
  divider: {
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  list: {
    marginTop: 12,
    paddingHorizontal: 20,
  },
  meta: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 8,
  },
  post: {
    paddingVertical: 16,
  },
  title: {
    ...Typography.bodyStrong,
    color: Colors.text,
  },
});
