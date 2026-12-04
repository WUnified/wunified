import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { CreateClubValues } from '../types';
import { ClubForm } from './ClubForm';

jest.mock('expo-router', () => ({ useRouter: () => ({}) }));

describe('ClubForm', () => {
  it('requires a name and submits trimmed details', () => {
    const submit = jest.fn<(values: CreateClubValues) => void>();
    render(<ClubForm buttonLabel="Create club" error={null} onSubmit={submit} saving={false} />);
    fireEvent.press(screen.getByRole('button', { name: 'Create club' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a club name.');
    expect(submit).not.toHaveBeenCalled();
    fireEvent.changeText(screen.getByLabelText('Club name'), ' Chess ');
    fireEvent.changeText(screen.getByLabelText('Club description'), ' Play games ');
    fireEvent.press(screen.getByRole('button', { name: 'Create club' }));
    expect(submit).toHaveBeenCalledWith({ name: 'Chess', description: 'Play games' });
  });
});
