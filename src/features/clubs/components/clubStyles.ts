import { StyleSheet } from 'react-native';

import { Colors, Radius } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';

export const clubStyles = StyleSheet.create({
  screen: { backgroundColor: Colors.background, flex: 1 },
  content: { gap: 12, padding: 16 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 16 },
  title: { ...Typography.sectionTitle, color: Colors.text, flex: 1 },
  heading: { ...Typography.cardTitle, color: Colors.text },
  text: { ...Typography.body, color: Colors.text },
  muted: { ...Typography.caption, color: Colors.textDim },
  error: { ...Typography.caption, color: Colors.danger },
  input: {
    ...Typography.body,
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    color: Colors.text,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  card: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: 8,
    padding: 14,
  },
  button: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  buttonText: { ...Typography.button, color: Colors.onPrimary },
  secondary: { backgroundColor: Colors.subtle },
  secondaryText: { ...Typography.button, color: Colors.text },
  row: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  image: { backgroundColor: Colors.subtle, borderRadius: Radius.md, height: 72, width: 72 },
  banner: { backgroundColor: Colors.subtle, borderRadius: Radius.md, height: 130, width: '100%' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
});
