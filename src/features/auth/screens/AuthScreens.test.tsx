import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import LoginScreen from './LoginScreen';
import SignupScreen from './SignupScreen';
import { TERMS_VERSION } from '../../legal';

const mockSignUp = jest.fn<(...args: unknown[]) => Promise<unknown>>();

jest.mock('../../../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signUp: (...args: unknown[]) => mockSignUp(...args),
    },
  },
}));

const noop = () => undefined;

function fillValidSignup() {
  fireEvent.changeText(screen.getByPlaceholderText('Username'), 'shocker');
  fireEvent.changeText(screen.getByPlaceholderText('Email'), 'student@wichita.edu');
  fireEvent.changeText(screen.getByPlaceholderText('Password'), 'long-enough');
}

describe('auth screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('keeps the login form, required-field validation, and signup link', () => {
    const onShowSignup = jest.fn();
    render(<LoginScreen onShowSignup={onShowSignup} />);

    expect(screen.getByLabelText('WUnified')).toBeTruthy();
    expect(screen.getByPlaceholderText('Email')).toBeTruthy();
    expect(screen.getByPlaceholderText('Password')).toBeTruthy();

    fireEvent.press(screen.getAllByText('Log in')[1]);
    expect(screen.getByText('Enter your email and password.')).toBeTruthy();

    fireEvent.press(screen.getByText('Create an account'));
    expect(onShowSignup).toHaveBeenCalledTimes(1);
  });

  it('keeps the signup fields, validation, and login link', () => {
    const onShowLogin = jest.fn();
    render(<SignupScreen onShowLogin={onShowLogin} onShowPrivacy={noop} onShowTerms={noop} />);

    expect(screen.getByLabelText('WUnified')).toBeTruthy();
    expect(screen.getByPlaceholderText('Username')).toBeTruthy();
    expect(screen.getByPlaceholderText('Email')).toBeTruthy();
    expect(screen.getByPlaceholderText('Password')).toBeTruthy();

    fireEvent.press(screen.getAllByText('Create account')[1]);
    expect(screen.getByText('Enter a username, email, and password.')).toBeTruthy();

    fireEvent.press(screen.getByText('I already have an account'));
    expect(onShowLogin).toHaveBeenCalledTimes(1);
  });

  it('preserves signup password length validation', () => {
    render(<SignupScreen onShowLogin={jest.fn()} onShowPrivacy={noop} onShowTerms={noop} />);
    fireEvent.changeText(screen.getByPlaceholderText('Username'), 'shocker');
    fireEvent.changeText(screen.getByPlaceholderText('Email'), 'student@wichita.edu');
    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'short');

    fireEvent.press(screen.getAllByText('Create account')[1]);
    expect(screen.getByText('Password must be at least 6 characters.')).toBeTruthy();
  });

  it('asks for a WSU email and explains a rejected non-WSU signup', async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Database error saving new user' },
    });
    render(<SignupScreen onShowLogin={jest.fn()} onShowPrivacy={noop} onShowTerms={noop} />);
    expect(
      screen.getByText('Use your WSU email (@wichita.edu or @shockers.wichita.edu).'),
    ).toBeTruthy();

    fireEvent.changeText(screen.getByPlaceholderText('Username'), 'shocker');
    fireEvent.changeText(screen.getByPlaceholderText('Email'), 'student@gmail.com');
    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'long-enough');
    fireEvent.press(screen.getByRole('checkbox'));
    fireEvent.press(screen.getAllByText('Create account')[1]);

    await waitFor(() =>
      expect(
        screen.getByText('Sign up with your WSU email (@wichita.edu or @shockers.wichita.edu).'),
      ).toBeTruthy(),
    );
  });

  describe('terms and privacy consent', () => {
    it('summarizes the stored data and starts unticked', () => {
      render(<SignupScreen onShowLogin={noop} onShowPrivacy={noop} onShowTerms={noop} />);

      expect(screen.getByText('What WUnified stores')).toBeTruthy();
      expect(screen.getByText(/admins can review individually reported messages/)).toBeTruthy();
      expect(screen.getByRole('checkbox').props.accessibilityState).toEqual({ checked: false });
    });

    it('refuses to create an account until the box is ticked', () => {
      render(<SignupScreen onShowLogin={noop} onShowPrivacy={noop} onShowTerms={noop} />);
      fillValidSignup();

      fireEvent.press(screen.getAllByText('Create account')[1]);

      expect(
        screen.getByText('Agree to the Terms of Use and Privacy Policy to create an account.'),
      ).toBeTruthy();
      expect(mockSignUp).not.toHaveBeenCalled();
    });

    it('sends the accepted terms version with the sign-up', async () => {
      mockSignUp.mockResolvedValueOnce({ data: { user: null, session: null }, error: null });
      render(<SignupScreen onShowLogin={noop} onShowPrivacy={noop} onShowTerms={noop} />);
      fillValidSignup();

      fireEvent.press(screen.getByRole('checkbox'));
      expect(screen.getByRole('checkbox').props.accessibilityState).toEqual({ checked: true });
      fireEvent.press(screen.getAllByText('Create account')[1]);

      await waitFor(() =>
        expect(mockSignUp).toHaveBeenCalledWith({
          email: 'student@wichita.edu',
          password: 'long-enough',
          options: { data: { username: 'shocker', terms_version: TERMS_VERSION } },
        }),
      );
    });

    it('opens the Terms of Use and the Privacy Policy', () => {
      const onShowTerms = jest.fn();
      const onShowPrivacy = jest.fn();
      render(
        <SignupScreen onShowLogin={noop} onShowPrivacy={onShowPrivacy} onShowTerms={onShowTerms} />,
      );

      fireEvent.press(screen.getByText('Terms of Use'));
      fireEvent.press(screen.getByText('Privacy Policy'));

      expect(onShowTerms).toHaveBeenCalledTimes(1);
      expect(onShowPrivacy).toHaveBeenCalledTimes(1);
    });
  });
});
