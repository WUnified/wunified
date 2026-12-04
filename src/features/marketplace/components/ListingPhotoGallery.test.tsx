import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { Dimensions, ScrollView, StyleSheet } from 'react-native';

import { ListingPhotoGallery } from './ListingPhotoGallery';

// The full-screen viewer has its own safe-area provider; the real one waits for native
// measurements and renders nothing in Jest.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

describe('ListingPhotoGallery', () => {
  it('renders every listing photo with its position', () => {
    const { getByLabelText, getByText, UNSAFE_getByType } = render(
      <ListingPhotoGallery
        images={['https://example.com/one.jpg', 'https://example.com/two.jpg']}
        listingTitle="Desk lamp"
      />,
    );

    const first = getByLabelText('Desk lamp, photo 1 of 2');
    const second = getByLabelText('Desk lamp, photo 2 of 2');
    expect(first.props.resizeMode).toBe('contain');
    expect(second.props.resizeMode).toBe('contain');
    expect(StyleSheet.flatten(first.props.style)).toMatchObject({
      height: 240,
      width: Dimensions.get('window').width,
    });
    expect(getByText('1 / 2 · Tap to enlarge')).toBeTruthy();
    fireEvent(UNSAFE_getByType(ScrollView), 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: Dimensions.get('window').width } },
    });
    expect(getByText('2 / 2 · Tap to enlarge')).toBeTruthy();
  });

  it('contains a single photo and hints that it can be enlarged', () => {
    const { getByLabelText, getByText } = render(
      <ListingPhotoGallery images={['https://example.com/one.jpg']} listingTitle="Desk lamp" />,
    );

    expect(getByLabelText('Desk lamp, photo 1 of 1').props.resizeMode).toBe('contain');
    expect(getByText('Tap to enlarge')).toBeTruthy();
  });

  it('opens the whole photo full screen when tapped, and closes it again', () => {
    const { getByLabelText, queryByLabelText } = render(
      <ListingPhotoGallery
        images={['https://example.com/one.jpg', 'https://example.com/two.jpg']}
        listingTitle="Desk lamp"
      />,
    );
    expect(queryByLabelText('Close photo')).toBeNull();

    fireEvent.press(getByLabelText('Enlarge photo 2 of 2'));
    expect(getByLabelText('Close photo')).toBeTruthy();

    fireEvent.press(getByLabelText('Close photo'));
    expect(queryByLabelText('Close photo')).toBeNull();
  });

  it('shows a friendly placeholder when a listing has no photos', () => {
    const { getByText } = render(<ListingPhotoGallery images={[]} listingTitle="Desk lamp" />);

    expect(getByText('No photo available')).toBeTruthy();
  });
});
