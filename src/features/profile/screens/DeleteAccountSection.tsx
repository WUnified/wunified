import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';
import { useDeleteAccount } from '../hooks';

// A two-step, in-screen confirmation rather than Alert.alert: React Native Web ignores
// Alert buttons, and deletion must be just as deliberate in the browser as on a phone.
export function DeleteAccountSection() {
  const [confirming, setConfirming] = useState(false);
  const { deleting, error, confirmDelete } = useDeleteAccount();

  if (!confirming) {
    return (
      <Pressable
        accessibilityLabel="Delete account"
        accessibilityRole="button"
        onPress={() => setConfirming(true)}
        style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}
      >
        <Text style={styles.linkLabel}>Delete account</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.heading}>
        Delete your account?
      </Text>
      <Text style={styles.body}>
        This permanently deletes your profile and content from the app. Clubs you own alone are
        deleted too. Reported content, reported chat attachments, and moderation records may be
        retained. File cleanup is best-effort, so other files may remain if cleanup fails. This
        can&apos;t be undone.
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <Pressable
        accessibilityLabel="Delete my account permanently"
        accessibilityRole="button"
        accessibilityState={{ disabled: deleting, busy: deleting }}
        disabled={deleting}
        onPress={() => void confirmDelete()}
        style={({ pressed }) => [styles.dangerButton, pressed && styles.pressed]}
      >
        {deleting ? (
          <ActivityIndicator color={Colors.onPrimary} />
        ) : (
          <Text style={styles.dangerLabel}>Delete my account permanently</Text>
        )}
      </Pressable>
      <Pressable
        accessibilityLabel="Keep my account"
        accessibilityRole="button"
        disabled={deleting}
        onPress={() => setConfirming(false)}
        style={({ pressed }) => [styles.keepButton, pressed && styles.pressed]}
      >
        <Text style={styles.keepLabel}>Keep my account</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    ...Typography.body,
    color: Colors.textDim,
    marginBottom: 12,
  },
  dangerButton: {
    alignItems: 'center',
    backgroundColor: Colors.danger,
    borderRadius: Radius.full,
    justifyContent: 'center',
    minHeight: 44,
  },
  dangerLabel: {
    ...Typography.label,
    color: Colors.onPrimary,
  },
  error: {
    ...Typography.caption,
    color: Colors.danger,
    marginBottom: 12,
  },
  heading: {
    ...Typography.label,
    color: Colors.text,
    marginBottom: 8,
  },
  keepButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 44,
  },
  keepLabel: {
    ...Typography.label,
    color: Colors.text,
  },
  linkButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  linkLabel: {
    ...Typography.label,
    color: Colors.danger,
  },
  panel: {
    borderColor: Colors.danger,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 16,
  },
  pressed: {
    opacity: 0.8,
  },
});
