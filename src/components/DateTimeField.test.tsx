import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type * as ReactNative from 'react-native';

import { DateTimeField } from './DateTimeField';

// The native wheel can't run in Jest; this stand-in lets a test "spin" it to a date.
jest.mock('@react-native-community/datetimepicker', () => {
  const { Pressable, Text } = jest.requireActual<typeof ReactNative>('react-native');
  const Picker = (props: { onChange: (event: unknown, date: Date) => void }) => (
    <Pressable
      accessibilityLabel="Spin picker"
      onPress={() => props.onChange({}, new Date(2026, 11, 10, 18, 30))}
    >
      <Text>picker</Text>
    </Pressable>
  );
  return { __esModule: true, default: Picker, DateTimePickerAndroid: { open: jest.fn() } };
});

describe('DateTimeField (iOS)', () => {
  const onChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the placeholder, then the picked date after Done', () => {
    render(
      <DateTimeField
        label="Start date"
        mode="date"
        onChange={onChange}
        placeholder="Pick a date"
        value=""
      />,
    );
    expect(screen.getByText('Pick a date')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Start date'));
    fireEvent.press(screen.getByLabelText('Spin picker'));
    fireEvent.press(screen.getByText('Done'));

    expect(onChange.mock.calls).toEqual([['2026-12-10']]);
  });

  it('changes nothing when the picker is cancelled', () => {
    render(
      <DateTimeField
        label="Start time"
        mode="time"
        onChange={onChange}
        placeholder="Pick a time"
        value="09:00"
      />,
    );
    expect(screen.getByText('9:00 AM')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Start time'));
    fireEvent.press(screen.getByLabelText('Spin picker'));
    fireEvent.press(screen.getByText('Cancel'));

    expect(onChange.mock.calls).toHaveLength(0);
  });

  it('does not open while disabled', () => {
    render(
      <DateTimeField
        disabled
        label="Start date"
        mode="date"
        onChange={onChange}
        placeholder="Pick a date"
        value=""
      />,
    );

    fireEvent.press(screen.getByLabelText('Start date'));

    expect(screen.queryByText('Done')).toBeNull();
  });
});
