import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MarketplaceScreen } from './MarketplaceScreen';
import { pickImage } from '../../../lib/pickImage';
import type { PickedImage } from '../../../lib/pickImage';
import { createListing, loadListings } from '../api';
import type { MarketplaceListing } from '../types';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useLocalSearchParams: () => ({}),
}));
jest.mock('../api', () => ({ loadListings: jest.fn(), createListing: jest.fn() }));
jest.mock('../../../lib/pickImage', () => ({ pickImage: jest.fn() }));
jest.mock('../../chat', () => ({
  useCreateMarketplaceChat: () => ({ saving: false, error: null, submit: jest.fn() }),
}));

const listing: MarketplaceListing = {
  id: 'listing-1',
  sellerId: 'seller-1',
  title: 'Desk lamp',
  description: 'A working desk lamp.',
  category: 'general',
  price: 12.5,
  condition: null,
  status: 'active',
  images: [],
  createdAt: '2026-10-08T10:00:00.000Z',
  updatedAt: '2026-10-08T10:00:00.000Z',
  seller: {
    userId: 'seller-1',
    username: 'shocker',
    displayName: 'Sam WSU',
    avatar: null,
    wsuVerified: true,
  },
};

function renderMarketplaceScreen() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
      }}
    >
      <MarketplaceScreen />
    </SafeAreaProvider>,
  );
}

describe('MarketplaceScreen', () => {
  // Call counts are asserted below, so each test starts from zero.
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('synchronizes favorite state between recent and grid cards without opening the listing', async () => {
    jest.mocked(loadListings).mockResolvedValue([listing]);
    const { getAllByLabelText, getByRole, queryByText } = renderMarketplaceScreen();

    // Choosing a category shows the full grid, so the listing is in both rows.
    await waitFor(() => expect(getAllByLabelText('Add to favorites')).toHaveLength(1));
    fireEvent.press(getByRole('button', { name: 'General' }));
    expect(getAllByLabelText('Add to favorites')).toHaveLength(2);
    fireEvent.press(getAllByLabelText('Add to favorites')[0]);
    expect(getAllByLabelText('Remove from favorites')).toHaveLength(2);
    expect(queryByText('A working desk lamp.')).toBeNull();
    fireEvent.press(getAllByLabelText('Remove from favorites')[1]);
    expect(getAllByLabelText('Add to favorites')).toHaveLength(2);
    fireEvent.press(getAllByLabelText('View Desk lamp')[0]);
    // Opens the listing's own screen instead of a popup over the grid.
    expect(mockPush.mock.calls).toEqual([
      [{ pathname: '/listings/[listingId]', params: { listingId: 'listing-1' } }],
    ]);
  });

  it('does not repeat Recently listed items in the grid while just browsing', async () => {
    const listings = ['a', 'b', 'c', 'd', 'e'].map((id, index) => ({
      ...listing,
      id,
      title: `Item ${id}`,
      createdAt: `2026-10-0${index + 1}T10:00:00.000Z`,
    }));
    jest.mocked(loadListings).mockResolvedValue(listings);
    const { getAllByLabelText, getByText } = renderMarketplaceScreen();

    await waitFor(() => expect(getByText('More listings')).toBeTruthy());
    for (const id of ['a', 'b', 'c', 'd', 'e']) {
      expect(getAllByLabelText(`View Item ${id}`)).toHaveLength(1);
    }
  });

  it('lists favorited listings in the Saved dropdown and opens their details', async () => {
    jest.mocked(loadListings).mockResolvedValue([listing]);
    const { getAllByLabelText, getByLabelText, getByText, queryByText } = renderMarketplaceScreen();

    // While browsing, the grid skips what Recently listed already shows, so one card.
    await waitFor(() => expect(getAllByLabelText('Add to favorites')).toHaveLength(1));
    fireEvent.press(getByLabelText('Saved listings'));
    expect(getByText(/No saved listings yet/)).toBeTruthy();
    fireEvent.press(getByLabelText('Saved listings'));
    expect(queryByText(/No saved listings yet/)).toBeNull();

    fireEvent.press(getAllByLabelText('Add to favorites')[0]);
    fireEvent.press(getByLabelText('Saved listings'));
    expect(getAllByLabelText('View Desk lamp')).toHaveLength(2);
    fireEvent.press(getAllByLabelText('View Desk lamp')[1]);
    expect(queryByText('Saved')).toBeNull();
    // Saved listings open the listing's own screen, like the grid does.
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/listings/[listingId]',
      params: { listingId: 'listing-1' },
    });
  });

  it('shows image upload progress when publishing through the screen', async () => {
    const photo: PickedImage = {
      data: new ArrayBuffer(8),
      contentType: 'image/jpeg',
      previewUri: 'file://photo.jpg',
    };
    let finishCreate: (createdListing: MarketplaceListing) => void = () => {};
    jest.mocked(loadListings).mockClear();
    jest.mocked(loadListings).mockResolvedValue([]);
    jest.mocked(pickImage).mockResolvedValueOnce(photo);
    jest.mocked(createListing).mockImplementation(
      async (_input, onImageUploadProgress) =>
        await new Promise<MarketplaceListing>((resolve) => {
          onImageUploadProgress?.({ completed: 0, total: 1 });
          finishCreate = resolve;
        }),
    );
    const { findByText, getByLabelText, getByRole } = renderMarketplaceScreen();

    fireEvent.press(getByLabelText('Create listing'));
    fireEvent.press(getByLabelText('Add photo'));
    await waitFor(() => expect(getByLabelText('Listing photo 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('Listing title'), 'Desk lamp');
    fireEvent.changeText(getByLabelText('Listing description'), 'Works well');
    fireEvent.changeText(getByLabelText('Listing price'), '12.50');
    fireEvent.press(getByRole('button', { name: 'Publish listing' }));

    expect(await findByText('Uploading photo 1 of 1…')).toBeTruthy();
    expect(createListing).toHaveBeenCalledWith(
      expect.objectContaining({ images: [photo] }),
      expect.any(Function),
    );

    finishCreate(listing);
    await waitFor(() => expect(loadListings).toHaveBeenCalledTimes(2));
  });

  it('filters listings by a price range and clears it from the chip', async () => {
    jest
      .mocked(loadListings)
      .mockResolvedValue([
        listing,
        { ...listing, id: 'listing-2', title: 'Mini fridge', price: 60 },
        { ...listing, id: 'listing-3', title: 'Free textbook', price: 0 },
      ]);
    const { getByLabelText, getByText, queryAllByLabelText, findAllByLabelText } =
      renderMarketplaceScreen();
    await findAllByLabelText('View Mini fridge');

    fireEvent.press(getByLabelText('Sort listings'));
    fireEvent.changeText(getByLabelText('Minimum price'), '10');
    fireEvent.changeText(getByLabelText('Maximum price'), '$50');
    fireEvent.press(getByLabelText('Apply price range'));

    expect(queryAllByLabelText('View Mini fridge')).toHaveLength(0);
    expect(queryAllByLabelText('View Free textbook')).toHaveLength(0);
    expect(queryAllByLabelText('View Desk lamp').length).toBeGreaterThan(0);
    expect(getByText('$10–$50 ✕')).toBeTruthy();

    fireEvent.press(getByLabelText('Clear price filter, $10–$50'));

    expect(queryAllByLabelText('View Mini fridge').length).toBeGreaterThan(0);
    expect(queryAllByLabelText('View Free textbook').length).toBeGreaterThan(0);
  });

  it('keeps the sheet open and explains an invalid price range', async () => {
    jest.mocked(loadListings).mockResolvedValue([listing]);
    const { getByLabelText, findByText, queryByText, findAllByLabelText } =
      renderMarketplaceScreen();
    await findAllByLabelText('View Desk lamp');

    fireEvent.press(getByLabelText('Sort listings'));
    fireEvent.changeText(getByLabelText('Minimum price'), '50');
    fireEvent.changeText(getByLabelText('Maximum price'), '10');
    fireEvent.press(getByLabelText('Apply price range'));

    expect(await findByText('The minimum price must not be above the maximum.')).toBeTruthy();
    expect(queryByText(/✕/)).toBeNull();
  });
});
