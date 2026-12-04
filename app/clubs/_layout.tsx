import { Redirect, Stack } from 'expo-router';

import { useSession } from '../../src/features/auth';

export default function ClubsLayout() {
  const { session } = useSession();
  if (!session) return <Redirect href="/(auth)/login" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
