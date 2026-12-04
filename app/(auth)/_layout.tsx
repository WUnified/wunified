import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { backgroundGradient } from '../../src/constants/colors';
import { useSession } from '../../src/features/auth';

export default function AuthLayout() {
  const { session } = useSession();

  if (session) {
    return <Redirect href="/(tabs)" />;
  }

  // Screens are transparent so the gradient behind the navigator shows through.
  return (
    <LinearGradient colors={backgroundGradient} style={styles.gradient}>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
});
