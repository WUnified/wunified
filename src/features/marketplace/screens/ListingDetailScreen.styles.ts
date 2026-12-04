import { StyleSheet } from 'react-native';

import { Colors, Radius } from '../../../constants/colors';
import { Fonts, Typography } from '../../../constants/typography';

export const styles = StyleSheet.create({
  category: {
    color: Colors.primary,
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  condition: {
    color: Colors.textDim,
    fontFamily: Fonts.body,
    fontSize: 13,
    marginTop: 7,
  },
  content: {
    padding: 20,
  },
  description: {
    ...Typography.body,
    color: Colors.textDim,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 14,
  },
  emptyTitle: {
    ...Typography.cardTitle,
    color: Colors.text,
    textAlign: 'center',
  },
  errorText: {
    ...Typography.body,
    color: Colors.danger,
    textAlign: 'center',
  },
  footer: {
    backgroundColor: Colors.background,
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerTitle: {
    ...Typography.cardTitle,
    color: Colors.text,
    flex: 1,
  },
  messageButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    justifyContent: 'center',
    minHeight: 50,
  },
  messageButtonLabel: {
    ...Typography.button,
    color: Colors.onPrimary,
  },
  messageError: {
    ...Typography.caption,
    color: Colors.danger,
    textAlign: 'center',
  },
  ownNote: {
    ...Typography.body,
    color: Colors.textDim,
    textAlign: 'center',
  },
  ownLink: {
    ...Typography.label,
    color: Colors.primary,
    textAlign: 'center',
  },
  posted: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.8,
  },
  price: {
    color: Colors.text,
    fontFamily: Fonts.heading,
    fontSize: 22,
    marginTop: 6,
  },
  retryButton: {
    borderColor: Colors.border,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryLabel: {
    ...Typography.label,
    color: Colors.text,
  },
  screen: {
    backgroundColor: Colors.background,
    flex: 1,
  },
  sellerAvatar: {
    alignItems: 'center',
    backgroundColor: Colors.subtle,
    borderRadius: Radius.full,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  sellerInitials: {
    color: Colors.text,
    fontFamily: Fonts.bold,
    fontSize: 14,
  },
  sellerLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  sellerName: {
    ...Typography.bodyStrong,
    color: Colors.text,
  },
  sellerRow: {
    alignItems: 'center',
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    padding: 12,
  },
  soldBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.subtle,
    borderRadius: Radius.full,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  soldLabel: {
    ...Typography.label,
    color: Colors.text,
  },
  title: {
    color: Colors.text,
    fontFamily: Fonts.headingHeavy,
    fontSize: 24,
    marginTop: 6,
  },
});
