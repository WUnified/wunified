import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { LegalDocumentScreen } from './LegalDocumentScreen';
import { PRIVACY_POLICY, TERMS_OF_USE } from '../content';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

describe('LegalDocumentScreen', () => {
  it('shows every section of the document and its date', () => {
    render(<LegalDocumentScreen document={TERMS_OF_USE} onBack={jest.fn()} />);

    expect(screen.getByRole('header', { name: 'Terms of Use' })).toBeTruthy();
    expect(screen.getByText('Last updated December 3, 2026')).toBeTruthy();
    for (const section of TERMS_OF_USE.sections) {
      expect(screen.getByRole('header', { name: section.heading })).toBeTruthy();
    }
  });

  it('tells students how to download or delete their data', () => {
    render(<LegalDocumentScreen document={PRIVACY_POLICY} onBack={jest.fn()} />);

    expect(screen.getByText(/download a copy of your data or permanently delete/)).toBeTruthy();
  });

  it('goes back', () => {
    const onBack = jest.fn();
    render(<LegalDocumentScreen document={PRIVACY_POLICY} onBack={onBack} />);

    fireEvent.press(screen.getByLabelText('Back'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
