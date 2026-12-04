import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { styles as profileStyles } from './ProfileScreen.styles';
import { Colors } from '../../../constants/colors';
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
        // Same look as Sign out beside it.
        style={({ pressed }) => [profileStyles.secondaryButton, pressed && styles.pressed]}
      >
        {exporting ? (
          <ActivityIndicator color={Colors.primary} />
        ) : (
          <Text style={profileStyles.secondaryButtonLabel}>Download my data</Text>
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
  error: {
    ...Typography.caption,
    color: Colors.danger,
    marginTop: 8,
  },
  pressed: {
    opacity: 0.8,
  },
});
