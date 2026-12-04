import { useLocalSearchParams } from 'expo-router';

import { PostDetailScreen } from '../../src/features/home';

export default function PostRoute() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  return <PostDetailScreen postId={postId} />;
}
