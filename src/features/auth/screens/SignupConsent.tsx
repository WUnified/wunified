import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';
import { DATA_SUMMARY } from '../../legal';

type Props = {
  accepted: boolean;
  onToggle: () => void;
  onShowTerms: () => void;
  onShowPrivacy: () => void;
};

// ETH-03/04: say what we collect before the account exists, and require an explicit
// opt-in (the box starts unticked) to the Terms of Use and Privacy Policy.
export function SignupConsent({ accepted, onToggle, onShowTerms, onShowPrivacy }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>What WUnified stores</Text>
      {DATA_SUMMARY.map((line) => (
        <Text key={line} style={styles.item}>
          {`•  ${line}`}
        </Text>
      ))}

      <View style={styles.agreeRow}>
        <Pressable
          accessibilityLabel="I agree to the Terms of Use and Privacy Policy"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
          hitSlop={8}
          onPress={onToggle}
          style={[styles.box, accepted && styles.boxChecked]}
        >
          {accepted ? <Text style={styles.check}>✓</Text> : null}
        </Pressable>
        <Text style={styles.agreeText}>
          I agree to the{' '}
          <Text accessibilityRole="link" onPress={onShowTerms} style={styles.link}>
            Terms of Use
          </Text>{' '}
          and{' '}
          <Text accessibilityRole="link" onPress={onShowPrivacy} style={styles.link}>
            Privacy Policy
          </Text>
          .
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  agreeRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  agreeText: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
  },
  box: {
    alignItems: 'center',
    borderColor: Colors.textDim,
    borderRadius: Radius.sm,
    borderWidth: 2,
    height: 26,
    justifyContent: 'center',
    width: 26,
  },
  boxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  check: {
    ...Typography.bodyStrong,
    color: Colors.onPrimary,
  },
  container: {
    backgroundColor: Colors.subtle,
    borderRadius: Radius.md,
    padding: 14,
  },
  heading: {
    ...Typography.bodyStrong,
    color: Colors.text,
    marginBottom: 6,
  },
  item: {
    ...Typography.caption,
    color: Colors.textDim,
    marginTop: 4,
  },
  link: {
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
});
