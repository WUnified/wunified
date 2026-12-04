import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { DeleteAccountSection } from './DeleteAccountSection';
import { useDeleteAccount } from '../hooks';

jest.mock('../hooks', () => ({ useDeleteAccount: jest.fn() }));

const useDelete = jest.mocked(useDeleteAccount);
const confirmDelete = jest.fn(() => Promise.resolve(true));

function mockHook(state: { deleting?: boolean; error?: string | null } = {}) {
  useDelete.mockReturnValue({
    deleting: state.deleting ?? false,
    error: state.error ?? null,
    confirmDelete,
  });
}

describe('DeleteAccountSection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHook();
  });

  it('asks for confirmation before deleting anything', () => {
    render(<DeleteAccountSection />);

    fireEvent.press(screen.getByLabelText('Delete account'));

    expect(screen.getByText('Delete your account?')).toBeTruthy();
    expect(screen.getByText(/can't be undone/)).toBeTruthy();
    expect(screen.getByText(/moderation records may be retained/)).toBeTruthy();
    expect(screen.getByText(/other files may remain/)).toBeTruthy();
    expect(confirmDelete.mock.calls).toHaveLength(0);
  });

  it('deletes only after the permanent-delete button is pressed', async () => {
    render(<DeleteAccountSection />);
    fireEvent.press(screen.getByLabelText('Delete account'));

    await act(() => {
      fireEvent.press(screen.getByLabelText('Delete my account permanently'));
      return Promise.resolve();
    });

    expect(confirmDelete.mock.calls).toHaveLength(1);
  });

  it('backs out without deleting', () => {
    render(<DeleteAccountSection />);
    fireEvent.press(screen.getByLabelText('Delete account'));

    fireEvent.press(screen.getByLabelText('Keep my account'));

    expect(screen.queryByText('Delete your account?')).toBeNull();
    expect(confirmDelete.mock.calls).toHaveLength(0);
  });

  it('shows the failure and blocks a second press while deleting', () => {
    mockHook({ deleting: true, error: 'Failed to delete account: offline' });
    render(<DeleteAccountSection />);
    fireEvent.press(screen.getByLabelText('Delete account'));

    expect(screen.getByRole('alert').props.children).toBe('Failed to delete account: offline');
    fireEvent.press(screen.getByLabelText('Delete my account permanently'));
    expect(confirmDelete.mock.calls).toHaveLength(0);
  });
});
