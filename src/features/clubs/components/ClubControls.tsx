import { useRouter } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { clubStyles as styles } from './clubStyles';
import { IconButton } from '../../../components/IconButton';
import { storageRepository } from '../../../lib/db';
import type { Club } from '../types';

export function ClubHeader({ title }: { title: string }) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      <IconButton
        accessibilityLabel="Back"
        iconSource={require('../../../../assets/back-icon.png') as ImageSourcePropType}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
      />
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

export function ClubButton({
  label,
  onPress,
  disabled = false,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={secondary ? styles.secondaryText : styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export function ClubCard({ club, onPress }: { club: Club; onPress: () => void }) {
  const logo = club.logo ? storageRepository.resolvePublicUrl('club-images', club.logo) : null;
  return (
    <Pressable
      accessibilityLabel={`View ${club.name}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {logo ? (
        <Image
          accessibilityLabel={`${club.name} logo`}
          source={{ uri: logo }}
          style={styles.image}
        />
      ) : null}
      <Text numberOfLines={2} style={styles.heading}>
        {club.name}
      </Text>
      {club.description ? (
        <Text numberOfLines={2} style={styles.muted}>
          {club.description}
        </Text>
      ) : null}
    </Pressable>
  );
}
