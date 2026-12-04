import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

import { backgroundGradient } from '../../src/constants/colors';
import { SignupScreen } from '../../src/features/auth';

export default function SignupRoute() {
  return (
    <LinearGradient colors={backgroundGradient} style={{ flex: 1 }}>
      <SignupScreen
        onShowLogin={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))}
        onShowPrivacy={() => router.push('/privacy')}
        onShowTerms={() => router.push('/terms')}
      />
    </LinearGradient>
  );
}
