import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

import { backgroundGradient } from '../../src/constants/colors';
import { LoginScreen } from '../../src/features/auth';

export default function LoginRoute() {
  return (
    <LinearGradient colors={backgroundGradient} style={{ flex: 1 }}>
      <LoginScreen onShowSignup={() => router.push('/(auth)/signup')} />
    </LinearGradient>
  );
}
