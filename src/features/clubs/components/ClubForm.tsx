import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { ClubButton } from './ClubControls';
import { clubStyles as styles } from './clubStyles';
import type { CreateClubValues } from '../types';

export function ClubForm({
  initialName = '',
  initialDescription = '',
  saving,
  error,
  buttonLabel,
  onSubmit,
}: {
  initialName?: string;
  initialDescription?: string;
  saving: boolean;
  error: string | null;
  buttonLabel: string;
  onSubmit: (values: CreateClubValues) => void;
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [validationError, setValidationError] = useState<string | null>(null);

  function submit() {
    if (!name.trim()) {
      setValidationError('Enter a club name.');
      return;
    }
    setValidationError(null);
    onSubmit({ name: name.trim(), description: description.trim() || null });
  }

  return (
    <View style={styles.content}>
      <Text style={styles.text}>Club name</Text>
      <TextInput
        accessibilityLabel="Club name"
        editable={!saving}
        maxLength={100}
        onChangeText={setName}
        style={styles.input}
        value={name}
      />
      <Text style={styles.text}>Description</Text>
      <TextInput
        accessibilityLabel="Club description"
        editable={!saving}
        maxLength={1000}
        multiline
        onChangeText={setDescription}
        style={styles.input}
        value={description}
      />
      {validationError || error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {validationError || error}
        </Text>
      ) : null}
      <ClubButton disabled={saving} label={saving ? 'Saving…' : buttonLabel} onPress={submit} />
    </View>
  );
}
