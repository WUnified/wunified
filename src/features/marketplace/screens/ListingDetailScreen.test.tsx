import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ListingDetailScreen } from './ListingDetailScreen';
import { useCreateMarketplaceChat } from '../../chat';
import { useListing } from '../listingDetail.hooks';
import type { MarketplaceListing } from '../types';

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../../auth', () => ({ useSession: () => ({ session: { user: { id: 'buyer-1' } } }) }));
jest.mock('../../chat', () => ({ useCreateMarketplaceChat: jest.fn() }));
jest.mock('../listingDetail.hooks', () => ({ useListing: jest.fn() }));

const listing: MarketplaceListing = {
  id: 'listing-1',
  sellerId: 'seller-1',
  title: 'Desk lamp',
  description: 'A working desk lamp.',
  category: 'general',
  price: 12.5,
  condition: 'Like new',
  status: 'active',
  images: [],
  createdAt: '2026-11-08T10:00:00.000Z',
  updatedAt: '2026-11-08T10:00:00.000Z',
  seller: {
    userId: 'seller-1',
    username: 'priya_s',
    displayName: 'Priya Shah',
    avatar: null,
    wsuVerified: true,
  },
};

const reload = jest.fn();
const submitChat = jest.fn<(input: { listingId: string }) => Promise<{ id: string } | null>>();

function mockListing(state: Partial<ReturnType<typeof useListing>>) {
  jest
    .mocked(useListing)
    .mockReturnValue({ listing: null, loading: false, error: null, reload, ...state });
}

describe('ListingDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useCreateMarketplaceChat).mockReturnValue({
      saving: false,
      success: false,
      error: null,
      submit: submitChat,
    } as never);
  });

  it('shows the listing with its price, condition, description and seller', () => {
    mockListing({ listing });
    render(<ListingDetailScreen listingId="listing-1" />);

    expect(screen.getByRole('header', { name: 'Desk lamp' })).toBeTruthy();
    expect(screen.getByText('$12.50')).toBeTruthy();
    expect(screen.getByText('Condition: Like new')).toBeTruthy();
    expect(screen.getByText('A working desk lamp.')).toBeTruthy();
    expect(screen.getByText('Priya Shah')).toBeTruthy();
    expect(screen.getByText('Listed Nov 8')).toBeTruthy();
  });

  it('opens the chat with the seller', async () => {
    mockListing({ listing });
    submitChat.mockResolvedValue({ id: 'chat-9' });
    render(<ListingDetailScreen listingId="listing-1" />);

    await act(() => {
      fireEvent.press(screen.getByRole('button', { name: 'Message seller' }));
      return Promise.resolve();
    });

    expect(submitChat.mock.calls).toEqual([[{ listingId: 'listing-1' }]]);
    expect(mockRouter.push.mock.calls).toEqual([
      [{ pathname: '/conversation/[chatId]', params: { chatId: 'chat-9' } }],
    ]);
  });

  it('points the seller to My listings instead of messaging themselves', () => {
    mockListing({ listing: { ...listing, sellerId: 'buyer-1' } });
    render(<ListingDetailScreen listingId="listing-1" />);

    expect(screen.queryByText('Message seller')).toBeNull();
    fireEvent.press(screen.getByText('Manage it in My listings'));
    expect(mockRouter.push.mock.calls).toEqual([['/listings/mine']]);
  });

  it('says a sold item is no longer for sale', () => {
    mockListing({ listing: { ...listing, status: 'sold' } });
    render(<ListingDetailScreen listingId="listing-1" />);

    expect(screen.getByText('Sold')).toBeTruthy();
    expect(screen.getByText('This item is no longer for sale.')).toBeTruthy();
  });

  it('shows loading, a retryable error, and a missing listing', () => {
    mockListing({ loading: true });
    const { rerender } = render(<ListingDetailScreen listingId="listing-1" />);
    expect(screen.getByLabelText('Loading listing')).toBeTruthy();

    mockListing({ error: 'Failed to load listing: offline' });
    rerender(<ListingDetailScreen listingId="listing-1" />);
    fireEvent.press(screen.getByText('Try again'));
    expect(reload).toHaveBeenCalledTimes(1);

    mockListing({});
    rerender(<ListingDetailScreen listingId="listing-1" />);
    expect(screen.getByText('This listing is no longer available.')).toBeTruthy();
  });

  it('goes back to where the student came from', () => {
    mockListing({ listing });
    render(<ListingDetailScreen listingId="listing-1" />);

    fireEvent.press(screen.getByLabelText('Back'));

    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });
});
