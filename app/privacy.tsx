import { router } from 'expo-router';

import { LegalDocumentScreen, PRIVACY_POLICY } from '../src/features/legal';

// Outside the (auth) and (tabs) groups so it opens whether or not you are signed in.
export default function PrivacyRoute() {
  return (
    <LegalDocumentScreen
      document={PRIVACY_POLICY}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
