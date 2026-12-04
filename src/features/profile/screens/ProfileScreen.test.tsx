import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ProfileScreen } from './ProfileScreen';
import { useAvatarUpload, useCurrentProfile, useProfileMutation } from '../hooks';
import type { ProfileRecord } from '../types';

const mockSignOut = jest.fn();

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../../auth', () => ({ useSignOut: () => mockSignOut }));
jest.mock('../api', () => ({
  ...jest.requireActual<Record<string, unknown>>('../api'),
  getAvatarUrl: (avatar: string | null) => (avatar ? `https://cdn.test/${avatar}` : null),
}));
// Spread the real module so hooks this test doesn't stub keep working.
jest.mock('../hooks', () => ({
  ...jest.requireActual<Record<string, unknown>>('../hooks'),
  useAvatarUpload: jest.fn(),
  useCurrentProfile: jest.fn(),
  useProfileMutation: jest.fn(),
}));

const useProfile = jest.mocked(useCurrentProfile);
const useMutation = jest.mocked(useProfileMutation);
const useAvatar = jest.mocked(useAvatarUpload);
const updateProfile = jest.fn<ReturnType<typeof useProfileMutation>['updateProfile']>();
const uploadAvatar = jest.fn<ReturnType<typeof useAvatarUpload>['uploadAvatar']>();

const profile: ProfileRecord = {
  user_id: 'user-1',
  username: 'shocker',
  display_name: 'WuShock',
  avatar: null,
  wsu_verified: true,
  created_at: '2026-01-15T00:00:00.000Z',
  updated_at: '2026-01-15T00:00:00.000Z',
};

function mockHooks(
  state: {
    profile?: ProfileRecord | null;
    loading?: boolean;
    error?: string | null;
    saveError?: string | null;
  } = {},
) {
  useProfile.mockReturnValue({
    profile: state.profile === undefined ? profile : state.profile,
    loading: state.loading ?? false,
    error: state.error ?? null,
  });
  useMutation.mockReturnValue({ saving: false, error: state.saveError ?? null, updateProfile });
  useAvatar.mockReturnValue({ uploading: false, error: null, uploadAvatar });
}

async function press(label: string) {
  await act(() => {
    fireEvent.press(screen.getByLabelText(label));
    return Promise.resolve();
  });
}

describe('ProfileScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHooks();
  });

  it('shows a spinner while loading and the error if loading fails', () => {
    mockHooks({ loading: true });
    const { rerender } = render(<ProfileScreen />);
    expect(screen.queryByText('WuShock')).toBeNull();

    mockHooks({ error: 'Failed to load profile: offline' });
    rerender(<ProfileScreen />);
    expect(screen.getByRole('alert').props.children).toBe('Failed to load profile: offline');
  });

  it('offers sign-out when the account has no profile', () => {
    mockHooks({ profile: null });
    render(<ProfileScreen />);

    expect(screen.getByText('Profile not found')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Sign out'));
    expect(mockSignOut.mock.calls).toHaveLength(1);
  });

  it('shows the profile details with a letter avatar and verified status', () => {
    render(<ProfileScreen />);

    expect(screen.getByText('WuShock')).toBeTruthy();
    expect(screen.getByText('W')).toBeTruthy();
    expect(screen.getByText('January 2026')).toBeTruthy();
    expect(screen.getByText('WSU Verified')).toBeTruthy();
    expect(screen.getByText('Verified')).toBeTruthy();
  });

  it('shows the photo and unverified status when those apply', () => {
    mockHooks({ profile: { ...profile, avatar: 'user-1/a.jpg', wsu_verified: false } });
    render(<ProfileScreen />);

    expect(screen.getByLabelText("WuShock's avatar").props.source).toEqual({
      uri: 'https://cdn.test/user-1/a.jpg',
    });
    expect(screen.getByText('Unverified')).toBeTruthy();
  });

  it('requires both names before saving', async () => {
    render(<ProfileScreen />);
    await press('Edit profile');

    fireEvent.changeText(screen.getByLabelText('Display name'), '   ');
    await press('Save profile');

    expect(screen.getByRole('alert').props.children).toBe(
      'Username and display name are required.',
    );
    expect(updateProfile.mock.calls).toHaveLength(0);
  });

  it('saves trimmed edits and shows the saved profile', async () => {
    updateProfile.mockResolvedValue({ ...profile, display_name: 'Shocker Fan' });
    render(<ProfileScreen />);
    await press('Edit profile');

    fireEvent.changeText(screen.getByLabelText('Display name'), '  Shocker Fan ');
    await press('Save profile');

    expect(updateProfile.mock.calls).toEqual([
      [{ username: 'shocker', display_name: 'Shocker Fan', avatar: null }],
    ]);
    expect(screen.getByText('Shocker Fan')).toBeTruthy();
    expect(screen.queryByLabelText('Save profile')).toBeNull();
  });

  it('keeps the form open and shows the error when saving fails', async () => {
    updateProfile.mockResolvedValue(null);
    mockHooks({ saveError: 'Failed to save profile: username taken' });
    render(<ProfileScreen />);
    await press('Edit profile');

    // An error left over from an earlier attempt stays hidden until the next save.
    expect(screen.queryByRole('alert')).toBeNull();
    await press('Save profile');

    expect(screen.getByRole('alert').props.children).toBe('Failed to save profile: username taken');
    expect(screen.getByLabelText('Save profile')).toBeTruthy();
  });

  it('cancels editing without saving', async () => {
    render(<ProfileScreen />);
    await press('Edit profile');
    fireEvent.changeText(screen.getByLabelText('Username'), 'someone_else');

    await press('Cancel editing');

    expect(screen.getAllByText('@shocker').length).toBeGreaterThan(0);
    expect(screen.queryByText('@someone_else')).toBeNull();
    expect(updateProfile.mock.calls).toHaveLength(0);
  });

  it('changes the photo and shows the new one', async () => {
    uploadAvatar.mockResolvedValue({ ...profile, avatar: 'user-1/new.jpg' });
    render(<ProfileScreen />);
    await press('Edit profile');

    await press('Change photo');

    expect(uploadAvatar.mock.calls).toEqual([[profile]]);
    expect(screen.getByLabelText('Current avatar').props.source).toEqual({
      uri: 'https://cdn.test/user-1/new.jpg',
    });
  });

  it('keeps the old photo when the picker is cancelled', async () => {
    uploadAvatar.mockResolvedValue(null);
    render(<ProfileScreen />);
    await press('Edit profile');

    await press('Change photo');

    expect(screen.queryByLabelText('Current avatar')).toBeNull();
  });
});
