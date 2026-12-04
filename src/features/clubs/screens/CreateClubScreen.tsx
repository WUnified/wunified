import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClubHeader } from '../components/ClubControls';
import { ClubForm } from '../components/ClubForm';
import { clubStyles as styles } from '../components/clubStyles';
import { useCreateClub } from '../hooks';
import type { CreateClubValues } from '../types';

export function CreateClubScreen() {
  const router = useRouter();
  const create = useCreateClub();
  async function submit(values: CreateClubValues) {
    const club = await create.submit(values);
    if (club) router.replace({ pathname: '/clubs/[clubId]', params: { clubId: club.id } });
  }
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <ClubHeader title="Create club" />
      <ScrollView keyboardShouldPersistTaps="handled">
        <ClubForm
          buttonLabel="Create club"
          error={create.error}
          onSubmit={(values) => void submit(values)}
          saving={create.saving}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
