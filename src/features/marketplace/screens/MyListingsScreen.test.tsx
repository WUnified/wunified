import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { AlertButton } from 'react-native';

import { MyListingsScreen } from './MyListingsScreen';
import { archiveListing, loadMyListings, markListingSold } from '../api';
import type { MarketplaceListing } from '../types';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: jest.fn(),
    canGoBack: () => true,
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

jest.mock('../api', () => ({
  archiveListing: jest.fn(),
  loadMyListings: jest.fn(),
  markListingSold: jest.fn(),
}));

function listing(
  id: string,
  title: string,
  status: MarketplaceListing['status'] = 'active',
): MarketplaceListing {
  return {
    id,
    sellerId: 'user-me',
    title,
    description: 'Gently used.',
    category: 'general',
    price: 20,
    condition: null,
    status,
    images: [],
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
    seller: {
      userId: 'user-me',
      username: 'demo',
      displayName: 'Demo Shocker',
      avatar: null,
      wsuVerified: true,
    },
  };
}

let alertSpy: jest.SpiedFunction<typeof Alert.alert>;

// Presses a button in the most recent alert. The press starts an async status update,
// so it runs inside an async act(), which waits for that update to settle.
async function pressAlertButton(label: string) {
  const buttons: AlertButton[] = alertSpy.mock.calls.at(-1)?.[2] ?? [];
  const onPress = buttons.find((button) => button.text === label)?.onPress;
  await act(() => {
    onPress?.();
    return Promise.resolve();
  });
}

async function press(element: Parameters<typeof fireEvent.press>[0]) {
  await act(() => {
    fireEvent.press(element);
    return Promise.resolve();
  });
}

describe('MyListingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest
      .mocked(loadMyListings)
      .mockResolvedValue([listing('lamp', 'Desk lamp'), listing('bike', 'Road bike', 'sold')]);
  });

  it('shows each listing with its status', async () => {
    const { findByText, getByText } = render(<MyListingsScreen />);

    expect(await findByText('Desk lamp')).toBeTruthy();
    expect(getByText('Active')).toBeTruthy();
    expect(getByText('Sold')).toBeTruthy();
  });

  it('offers "Mark sold" only for listings that have not sold', async () => {
    const { findByLabelText, queryByLabelText } = render(<MyListingsScreen />);

    expect(await findByLabelText('Mark Desk lamp as sold')).toBeTruthy();
    expect(queryByLabelText('Mark Road bike as sold')).toBeNull();
  });

  it('relabels a listing as sold once the update succeeds', async () => {
    jest.mocked(markListingSold).mockResolvedValue(listing('lamp', 'Desk lamp', 'sold'));
    const { findByLabelText, queryByLabelText, getAllByText } = render(<MyListingsScreen />);

    await press(await findByLabelText('Mark Desk lamp as sold'));

    expect(queryByLabelText('Mark Desk lamp as sold')).toBeNull();
    expect(markListingSold).toHaveBeenCalledWith('lamp');
    expect(getAllByText('Sold')).toHaveLength(2);
  });

  it('asks before removing, and drops the listing once removed', async () => {
    jest.mocked(archiveListing).mockResolvedValue(listing('lamp', 'Desk lamp', 'archived'));
    const { findByLabelText, queryByText } = render(<MyListingsScreen />);

    fireEvent.press(await findByLabelText('Remove Desk lamp'));
    expect(archiveListing).not.toHaveBeenCalled();

    await pressAlertButton('Remove');

    expect(queryByText('Desk lamp')).toBeNull();
    expect(archiveListing).toHaveBeenCalledWith('lamp');
  });

  it('keeps the listing and shows the error when removing fails', async () => {
    jest
      .mocked(archiveListing)
      .mockRejectedValue(new Error('Failed to remove listing: network down'));
    const { findByLabelText, findByText, getByText } = render(<MyListingsScreen />);

    fireEvent.press(await findByLabelText('Remove Desk lamp'));
    await pressAlertButton('Remove');

    expect(await findByText('Failed to remove listing: network down')).toBeTruthy();
    expect(getByText('Desk lamp')).toBeTruthy();
  });

  it('explains the empty state', async () => {
    jest.mocked(loadMyListings).mockResolvedValue([]);
    const { findByText } = render(<MyListingsScreen />);

    expect(await findByText('No listings yet')).toBeTruthy();
  });

  it('shows a load failure with a way to retry', async () => {
    jest.mocked(loadMyListings).mockRejectedValueOnce(new Error('Failed to load your listings'));
    const { findByText, getByLabelText } = render(<MyListingsScreen />);

    expect(await findByText('Failed to load your listings')).toBeTruthy();
    await press(getByLabelText('Retry loading your listings'));

    expect(await findByText('Desk lamp')).toBeTruthy();
  });
});
