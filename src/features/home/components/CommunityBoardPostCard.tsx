import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { styles } from './CommunityBoardPostCard.styles';
import { Colors } from '../../../constants/colors';
import { confirmDestructive } from '../../../lib/confirmDestructive';
import { storageRepository } from '../../../lib/db';
import {
  useCommunityComments,
  useCreateCommunityComment,
  useDeleteCommunityComment,
  useDeleteCommunityPost,
} from '../hooks';
import type { CommunityComment, CommunityPost } from '../types';

const commentIcon = require('../../../../assets/message-circle.png') as ImageSourcePropType;

// "Comment" invites the first reply; otherwise the count, so a busy thread looks busy.
export function formatCommentCount(count: number): string {
  if (count === 0) return 'Comment';
  return count === 1 ? '1 comment' : `${count} comments`;
}

interface CommunityBoardPostCardProps {
  post: CommunityPost;
  /** The signed-in user; their own post and comments get a Delete action. */
  currentUserId?: string | null;
  onDeleted?: (postId: string) => void;
  /** In the feed: opens the post's own screen from the post or its comment count. */
  onOpen?: () => void;
  /** On the post's own screen: comments start open. */
  expanded?: boolean;
}

export function CommunityBoardPostCard({
  post,
  currentUserId = null,
  onDeleted,
  onOpen,
  expanded = false,
}: CommunityBoardPostCardProps) {
  const [commentsVisible, setCommentsVisible] = useState(expanded);
  const [commentBody, setCommentBody] = useState('');
  const [createdComments, setCreatedComments] = useState<CommunityComment[]>([]);
  const commentsFeed = useCommunityComments(commentsVisible ? post.id : null);
  const createComment = useCreateCommunityComment();
  const deletePost = useDeleteCommunityPost();
  const deleteComment = useDeleteCommunityComment();
  // Deleted comments are hidden locally rather than refetched, the same way new ones
  // are added locally, so the open thread doesn't flash back to "Loading comments…".
  const [deletedCommentIds, setDeletedCommentIds] = useState<string[]>([]);
  const isOwnPost = currentUserId !== null && post.authorId === currentUserId;
  const visibleComments = mergeComments(
    commentsFeed.comments,
    createdComments.filter((comment) => comment.postId === post.id),
  ).filter((comment) => !deletedCommentIds.includes(comment.id));
  // The feed's count is from when it loaded; add comments posted since on this card and
  // drop the ones deleted here.
  const commentCount = Math.max(
    0,
    post.commentCount +
      createdComments.filter((comment) => comment.postId === post.id).length -
      deletedCommentIds.length,
  );
  const authorName = post.author?.displayName || post.author?.username || 'Community member';
  const authorMeta = [
    post.author?.username ? `@${post.author.username}` : null,
    formatPostTime(post.createdAt),
  ]
    .filter(Boolean)
    .join(' · ');
  const initials = authorName.charAt(0).toUpperCase();

  async function handleCreateComment() {
    const body = commentBody.trim();
    if (!body) return;

    const createdComment = await createComment.submit({ postId: post.id, body });
    if (!createdComment) return;

    setCommentBody('');
    setCreatedComments((current) =>
      current.some((comment) => comment.id === createdComment.id)
        ? current
        : [...current, createdComment],
    );
  }

  function confirmDeletePost() {
    confirmDestructive({
      title: 'Delete post?',
      message: 'This removes the post and its comments for everyone.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        void deletePost.submit(post).then((result) => {
          // submit resolves to null on failure; void operations resolve to undefined.
          if (result !== null) onDeleted?.(post.id);
        });
      },
    });
  }

  function confirmDeleteComment(commentId: string) {
    confirmDestructive({
      title: 'Delete comment?',
      message: 'This removes your comment for everyone.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        void deleteComment.submit(commentId).then((result) => {
          if (result !== null) setDeletedCommentIds((current) => [...current, commentId]);
        });
      },
    });
  }

  return (
    <View style={styles.card}>
      <View style={styles.authorRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarInitial}>{initials}</Text>
          {post.author?.avatar ? (
            <Image
              source={{
                uri: storageRepository.resolvePublicUrl('avatars', post.author.avatar) ?? undefined,
              }}
              style={styles.avatarImage}
            />
          ) : null}
        </View>
        <View style={styles.authorDetails}>
          <View style={styles.authorNameRow}>
            <Text numberOfLines={1} style={styles.authorName}>
              {authorName}
            </Text>
            {post.author?.wsuVerified ? <Text style={styles.verified}>✓</Text> : null}
          </View>
          <Text style={styles.postTime}>{authorMeta}</Text>
        </View>
      </View>

      {onOpen ? (
        <Pressable
          accessibilityHint="Opens the post and its comments"
          accessibilityLabel={`Open post: ${post.title}`}
          accessibilityRole="button"
          onPress={onOpen}
        >
          <Text style={styles.title}>{post.title}</Text>
          <Text numberOfLines={4} style={styles.body}>
            {post.body}
          </Text>
        </Pressable>
      ) : (
        <>
          <Text style={styles.title}>{post.title}</Text>
          <Text style={styles.body}>{post.body}</Text>
        </>
      )}

      <View style={styles.actions}>
        <Pressable
          accessibilityLabel={
            onOpen
              ? `${formatCommentCount(commentCount)}, open post`
              : commentsVisible
                ? 'Hide comments'
                : 'Show comments'
          }
          accessibilityRole="button"
          onPress={onOpen ?? (() => setCommentsVisible((visible) => !visible))}
          style={({ pressed }) => [styles.commentAction, pressed && styles.pressed]}
        >
          <Image
            accessibilityIgnoresInvertColors
            resizeMode="contain"
            source={commentIcon}
            style={styles.commentIcon}
          />
          <Text style={styles.commentActionText}>{formatCommentCount(commentCount)}</Text>
        </Pressable>
        {isOwnPost ? (
          <Pressable
            accessibilityLabel="Delete post"
            accessibilityRole="button"
            disabled={deletePost.saving}
            onPress={confirmDeletePost}
            style={({ pressed }) => [styles.commentAction, pressed && styles.pressed]}
          >
            <Text style={styles.deleteActionText}>
              {deletePost.saving ? 'Deleting…' : 'Delete'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {deletePost.error ? (
        <Text accessibilityRole="alert" style={styles.commentError}>
          {deletePost.error}
        </Text>
      ) : null}

      {commentsVisible ? (
        <View style={styles.commentsSection}>
          {commentsFeed.loading ? (
            <Text style={styles.commentState}>Loading comments…</Text>
          ) : commentsFeed.error ? (
            <View>
              <Text style={styles.commentError}>{commentsFeed.error}</Text>
              <Pressable accessibilityRole="button" onPress={() => void commentsFeed.reload()}>
                <Text style={styles.commentLink}>Try again</Text>
              </Pressable>
            </View>
          ) : visibleComments.length ? (
            visibleComments.map((comment) => (
              <CommentRow
                comment={comment}
                key={comment.id}
                onDelete={
                  currentUserId !== null && comment.authorId === currentUserId
                    ? () => confirmDeleteComment(comment.id)
                    : undefined
                }
              />
            ))
          ) : (
            <Text style={styles.commentState}>No comments yet.</Text>
          )}
          {commentsFeed.hasMore ? (
            <Pressable
              accessibilityRole="button"
              disabled={commentsFeed.loadingMore}
              onPress={() => void commentsFeed.loadMore()}
            >
              <Text style={styles.commentLink}>
                {commentsFeed.loadingMore ? 'Loading…' : 'Load more comments'}
              </Text>
            </Pressable>
          ) : null}

          <View style={styles.commentComposer}>
            <TextInput
              accessibilityLabel="Write a comment"
              editable={!createComment.saving}
              onChangeText={setCommentBody}
              onSubmitEditing={() => void handleCreateComment()}
              placeholder="Write a comment…"
              placeholderTextColor={Colors.textDim}
              returnKeyType="send"
              style={styles.commentInput}
              value={commentBody}
            />
            <Pressable
              accessibilityLabel="Send comment"
              accessibilityRole="button"
              disabled={createComment.saving || !commentBody.trim()}
              onPress={() => void handleCreateComment()}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <Text style={styles.commentLink}>{createComment.saving ? 'Sending…' : 'Send'}</Text>
            </Pressable>
          </View>
          {createComment.error || deleteComment.error ? (
            <Text accessibilityRole="alert" style={styles.commentError}>
              {createComment.error ?? deleteComment.error}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function mergeComments(
  loadedComments: CommunityComment[],
  createdComments: CommunityComment[],
): CommunityComment[] {
  const seenIds = new Set<string>();
  return [...loadedComments, ...createdComments].filter((comment) => {
    if (seenIds.has(comment.id)) return false;
    seenIds.add(comment.id);
    return true;
  });
}

function CommentRow({ comment, onDelete }: { comment: CommunityComment; onDelete?: () => void }) {
  const author = comment.author?.displayName || comment.author?.username || 'Community member';

  return (
    <View style={styles.commentRow}>
      <View style={styles.commentHeader}>
        <Text style={styles.commentAuthor}>{author}</Text>
        {onDelete ? (
          <Pressable
            accessibilityLabel="Delete comment"
            accessibilityRole="button"
            onPress={onDelete}
          >
            <Text style={styles.deleteActionText}>Delete</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.commentBody}>{comment.body}</Text>
    </View>
  );
}

function formatPostTime(value: string) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return '';

  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(timestamp);
}
