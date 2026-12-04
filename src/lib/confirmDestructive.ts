import { Alert, Platform } from 'react-native';

export type DestructiveConfirm = {
  title: string;
  message: string;
  /** The destructive button's label, e.g. "Delete" or "Remove". */
  confirmLabel: string;
  onConfirm: () => void;
};

/**
 * Asks before a destructive action. React Native Web's Alert.alert is a no-op, so on
 * the web build (the live site) buttons passed to it never appear and the action could
 * never be confirmed; the browser's own confirm dialog is used there instead.
 */
export function confirmDestructive({
  title,
  message,
  confirmLabel,
  onConfirm,
}: DestructiveConfirm): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
