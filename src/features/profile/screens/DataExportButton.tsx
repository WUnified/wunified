import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';
import { saveDataExport } from '../dataExport';

export function DataExportButton() {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePress() {
    setExporting(true);
    setError(null);
    try {
      await saveDataExport();
    } catch (exportError: unknown) {
      setError(exportError instanceof Error ? exportError.message : 'Unable to export your data.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <View>
      <Pressable
        accessibilityHint="Saves a copy of your profile, listings, posts, events, clubs, and messages"
        accessibilityLabel="Download my data"
        accessibilityRole="button"
        accessibilityState={{ disabled: exporting, busy: exporting }}
        disabled={exporting}
        onPress={() => void handlePress()}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        {exporting ? (
          <ActivityIndicator color={Colors.primary} />
        ) : (
          <Text style={styles.label}>Download my data</Text>
        )}
      </Pressable>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderColor: Colors.border,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
  },
  error: {
    ...Typography.caption,
    color: Colors.danger,
    marginTop: 8,
  },
  label: {
    ...Typography.label,
    color: Colors.text,
  },
  pressed: {
    opacity: 0.8,
  },
});
