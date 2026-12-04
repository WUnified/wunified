import { router } from 'expo-router';

import { LegalDocumentScreen, TERMS_OF_USE } from '../src/features/legal';

// Outside the (auth) and (tabs) groups so it opens whether or not you are signed in.
export default function TermsRoute() {
  return (
    <LegalDocumentScreen
      document={TERMS_OF_USE}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
