import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { IconButton } from './IconButton';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/typography';

const backIcon = require('../../assets/back-icon.png') as ImageSourcePropType;

type Props = {
  title: string;
  /** Where Back goes when the screen was opened from a link with nothing behind it. */
  fallbackHref?: '/' | '/community' | '/chat' | '/profile';
};

// The top bar for screens pushed over the tabs (a listing, post, event, profile or
// Settings): Back plus a one-line title. iOS swipe-back comes from the Stack itself.
export function ScreenHeader({ title, fallbackHref = '/' }: Props) {
  const router = useRouter();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref);
  }

  return (
    <View style={styles.header}>
      <IconButton accessibilityLabel="Back" iconSource={backIcon} onPress={goBack} />
      <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  title: {
    ...Typography.cardTitle,
    color: Colors.text,
    flex: 1,
  },
});
