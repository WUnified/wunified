import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '../../../components/IconButton';
import { Colors } from '../../../constants/colors';
import { Typography } from '../../../constants/typography';
import type { LegalDocument } from '../content';

const backIcon = require('../../../../assets/back-icon.png') as ImageSourcePropType;

type Props = {
  document: LegalDocument;
  onBack: () => void;
};

export function LegalDocumentScreen({ document, onBack }: Props) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <IconButton accessibilityLabel="Back" iconSource={backIcon} onPress={onBack} />
        <Text accessibilityRole="header" style={styles.title}>
          {document.title}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.updated}>Last updated {document.updated}</Text>
        {document.sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text accessibilityRole="header" style={styles.heading}>
              {section.heading}
            </Text>
            {section.body.map((paragraph) => (
              <Text key={paragraph} style={styles.body}>
                {paragraph}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: {
    ...Typography.body,
    color: Colors.textDim,
    marginTop: 6,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  heading: {
    ...Typography.bodyStrong,
    color: Colors.text,
  },
  screen: {
    backgroundColor: Colors.background,
    flex: 1,
  },
  section: {
    marginTop: 20,
  },
  title: {
    ...Typography.screenTitle,
    color: Colors.text,
  },
  updated: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
});
