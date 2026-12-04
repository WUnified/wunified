import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { describeValue, fromPickerDate, toPickerDate } from './dateTimeValues';
import type { DateTimeMode } from './dateTimeValues';
import { Colors, Radius } from '../constants/colors';
import { Typography } from '../constants/typography';

export type DateTimeFieldProps = {
  mode: DateTimeMode;
  /** "YYYY-MM-DD" for dates, 24-hour "HH:MM" for times, or "" when empty. */
  value: string;
  onChange: (value: string) => void;
  /** Read by screen readers and used as the web input's label. */
  label: string;
  placeholder: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

// Tap-to-pick replacement for typing dates. Android opens the system dialog; iOS shows
// the wheel in a bottom sheet with Done, since its inline picker has no confirm step.
// DateTimeField.web.tsx is the browser version.
export function DateTimeField({
  mode,
  value,
  onChange,
  label,
  placeholder,
  disabled = false,
  style,
}: DateTimeFieldProps) {
  const [draft, setDraft] = useState<Date | null>(null);
  const shown = describeValue(mode, value);

  function open() {
    const start = toPickerDate(mode, value);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        mode,
        value: start,
        onChange: (event, picked) => {
          if (event.type === 'set' && picked) onChange(fromPickerDate(mode, picked));
        },
      });
      return;
    }
    setDraft(start);
  }

  function confirm() {
    if (draft) onChange(fromPickerDate(mode, draft));
    setDraft(null);
  }

  return (
    <>
      <Pressable
        accessibilityHint={`Opens a ${mode} picker`}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityValue={{ text: shown ?? 'Not set' }}
        disabled={disabled}
        onPress={open}
        style={({ pressed }) => [styles.field, pressed && styles.pressed, style]}
      >
        <Text style={shown ? styles.value : styles.placeholder}>{shown ?? placeholder}</Text>
      </Pressable>
      <Modal
        animationType="slide"
        onRequestClose={() => setDraft(null)}
        transparent
        visible={draft !== null}
      >
        <Pressable
          accessibilityLabel="Close picker"
          onPress={() => setDraft(null)}
          style={styles.backdrop}
        />
        <View style={styles.sheet}>
          <View style={styles.toolbar}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setDraft(null)}
              style={styles.toolbarButton}
            >
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
            <Text style={styles.sheetTitle}>{label}</Text>
            <Pressable accessibilityRole="button" onPress={confirm} style={styles.toolbarButton}>
              <Text style={styles.done}>Done</Text>
            </Pressable>
          </View>
          {draft ? (
            <DateTimePicker
              display="spinner"
              mode={mode}
              onChange={(_event, picked) => {
                if (picked) setDraft(picked);
              }}
              textColor={Colors.text}
              themeVariant="dark"
              value={draft}
            />
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: 'rgba(5, 13, 31, 0.6)',
    flex: 1,
  },
  cancel: {
    ...Typography.body,
    color: Colors.textDim,
  },
  done: {
    ...Typography.label,
    color: Colors.primary,
  },
  field: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  placeholder: {
    ...Typography.body,
    color: Colors.textDim,
  },
  pressed: {
    opacity: 0.8,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingBottom: 32,
  },
  sheetTitle: {
    ...Typography.label,
    color: Colors.text,
  },
  toolbar: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  toolbarButton: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  value: {
    ...Typography.body,
    color: Colors.text,
  },
});
