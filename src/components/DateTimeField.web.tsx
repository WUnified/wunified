import { createElement } from 'react';
import type { CSSProperties } from 'react';
import { View } from 'react-native';

import type { DateTimeFieldProps } from './DateTimeField';
import { Colors, Radius } from '../constants/colors';
import { Fonts } from '../constants/typography';

// The browser version of DateTimeField: a native <input type="date|time">, so desktop
// and mobile browsers show their own pickers. Its value format ("2026-12-10", "18:30")
// is exactly what the form already stores.
export function DateTimeField({
  mode,
  value,
  onChange,
  label,
  disabled = false,
  style,
}: DateTimeFieldProps) {
  return (
    <View style={style}>
      {createElement('input', {
        'aria-label': label,
        disabled,
        onChange: (event: { target: { value: string } }) => onChange(event.target.value),
        style: inputStyle,
        type: mode,
        value,
      })}
    </View>
  );
}

const inputStyle: CSSProperties = {
  backgroundColor: Colors.background,
  border: `1px solid ${Colors.border}`,
  borderRadius: Radius.md,
  boxSizing: 'border-box',
  color: Colors.text,
  // Makes the browser draw its calendar and clock icons for a dark background.
  colorScheme: 'dark',
  fontFamily: Fonts.body,
  fontSize: 16,
  minHeight: 44,
  padding: '10px 12px',
  width: '100%',
};
