import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '../../../constants/colors';
import { confirmDestructive } from '../../../lib/confirmDestructive';
import { storageRepository } from '../../../lib/db';
import { pickImage } from '../../../lib/pickImage';
import { useSession } from '../../auth';
import { ClubButton, ClubHeader } from '../components/ClubControls';
import { ClubForm } from '../components/ClubForm';
import { ClubMembers } from '../components/ClubMembers';
import { clubStyles as styles } from '../components/clubStyles';
import {
  useChangeClubImage,
  useClub,
  useDeleteClub,
  useLeaveClub,
  useMyClubMemberships,
  useRequestToJoinClub,
  useUpdateClub,
} from '../hooks';
import type { CreateClubValues } from '../types';

export function ClubScreen() {
  const { clubId = '' } = useLocalSearchParams<{ clubId: string }>();
  const router = useRouter();
  const { session } = useSession();
  const club = useClub(clubId);
  const memberships = useMyClubMemberships();
  const join = useRequestToJoinClub();
  const leave = useLeaveClub();
  const update = useUpdateClub();
  const remove = useDeleteClub();
  const image = useChangeClubImage();
  const [editing, setEditing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [pickingImage, setPickingImage] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const membership = memberships.data?.find((item) => item.clubId === clubId);
  const membershipAvailable = !memberships.loading && !memberships.error;
  const isOwner =
    membershipAvailable && membership?.status === 'active' && membership.role === 'owner';
  const isManager =
    membershipAvailable &&
    membership?.status === 'active' &&
    (membership.role === 'owner' || membership.role === 'admin');
  const busy =
    join.saving || leave.saving || update.saving || remove.saving || image.saving || pickingImage;
  const actionError =
    join.error || leave.error || update.error || remove.error || image.error || imageError;

  async function requestJoin() {
    if (await join.submit(clubId)) {
      setNotice('Join request sent.');
      await memberships.reload();
    }
  }

  function confirmLeave() {
    const pending = membership?.status === 'pending';
    confirmDestructive({
      title: pending ? 'Cancel join request?' : 'Leave club?',
      message: isOwner
        ? 'If you are the last active owner, leaving permanently deletes this club and its chats.'
        : pending
          ? 'Your request to join will be cancelled.'
          : 'You will leave this club.',
      confirmLabel: pending ? 'Cancel request' : 'Leave',
      onConfirm: () =>
        void (async () => {
          const result = await leave.submit(clubId);
          if (result !== null) router.replace('/clubs');
        })(),
    });
  }

  function confirmDelete() {
    confirmDestructive({
      title: 'Delete club?',
      message: 'This permanently deletes the club. Clubs with chats cannot be deleted directly.',
      confirmLabel: 'Delete',
      onConfirm: () =>
        void (async () => {
          const result = await remove.submit(clubId);
          if (result !== null) router.replace('/clubs');
        })(),
    });
  }

  async function save(values: CreateClubValues) {
    if (await update.submit({ clubId, changes: values })) {
      setEditing(false);
      setNotice('Club details updated.');
      await club.reload();
    }
  }

  async function changeImage(kind: 'logo' | 'banner') {
    if (!club.data) return;
    setImageError(null);
    setPickingImage(true);
    try {
      const source = await pickImage();
      if (source && (await image.submit({ club: club.data, kind, source }))) {
        setNotice(`Club ${kind} updated.`);
        await club.reload();
      }
    } catch (error: unknown) {
      setImageError(error instanceof Error ? error.message : 'Unable to select an image.');
    } finally {
      setPickingImage(false);
    }
  }

  const logo = club.data?.logo
    ? storageRepository.resolvePublicUrl('club-images', club.data.logo)
    : null;
  const banner = club.data?.banner
    ? storageRepository.resolvePublicUrl('club-images', club.data.banner)
    : null;
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <ClubHeader title="Club profile" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {club.loading || memberships.loading ? (
          <ActivityIndicator accessibilityLabel="Loading club" color={Colors.primary} />
        ) : null}
        {club.error || memberships.error ? (
          <>
            <Text accessibilityRole="alert" style={styles.error}>
              {club.error || memberships.error}
            </Text>
            <ClubButton
              label="Try again"
              onPress={() => {
                void club.reload();
                void memberships.reload();
              }}
              secondary
            />
          </>
        ) : null}
        {club.data ? (
          <>
            {banner ? (
              <Image
                accessibilityLabel={`${club.data.name} banner`}
                source={{ uri: banner }}
                style={styles.banner}
              />
            ) : null}
            {logo ? (
              <Image
                accessibilityLabel={`${club.data.name} logo`}
                source={{ uri: logo }}
                style={styles.image}
              />
            ) : null}
            <Text accessibilityRole="header" style={styles.title}>
              {club.data.name}
            </Text>
            {club.data.description ? (
              <Text style={styles.text}>{club.data.description}</Text>
            ) : null}
            {notice ? (
              <Text accessibilityRole="status" style={styles.text}>
                {notice}
              </Text>
            ) : null}
            {actionError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {actionError}
              </Text>
            ) : null}
            {!memberships.loading && !memberships.error ? (
              membership ? (
                <>
                  <Text style={styles.muted}>
                    Membership: {membership.status} · {membership.role}
                  </Text>
                  <ClubButton
                    disabled={busy}
                    label={membership.status === 'pending' ? 'Cancel request' : 'Leave club'}
                    onPress={confirmLeave}
                    secondary
                  />
                </>
              ) : (
                <ClubButton
                  disabled={busy}
                  label="Request to join"
                  onPress={() => void requestJoin()}
                />
              )
            ) : null}
            {isOwner ? (
              <>
                <ClubButton
                  disabled={busy}
                  label={editing ? 'Cancel editing' : 'Edit club'}
                  onPress={() => setEditing(!editing)}
                  secondary
                />
                {editing ? (
                  <ClubForm
                    buttonLabel="Save changes"
                    error={update.error}
                    initialDescription={club.data.description ?? ''}
                    initialName={club.data.name}
                    onSubmit={(values) => void save(values)}
                    saving={busy}
                  />
                ) : null}
                <View style={styles.row}>
                  <ClubButton
                    disabled={busy}
                    label="Change logo"
                    onPress={() => void changeImage('logo')}
                    secondary
                  />
                  <ClubButton
                    disabled={busy}
                    label="Change banner"
                    onPress={() => void changeImage('banner')}
                    secondary
                  />
                  <ClubButton
                    disabled={busy}
                    label="Delete club"
                    onPress={confirmDelete}
                    secondary
                  />
                </View>
              </>
            ) : null}
            {isManager && session?.user.id ? (
              <ClubMembers
                actorId={session.user.id}
                actorRole={membership.role}
                clubId={clubId}
                onChanged={() => {
                  setNotice('Membership updated.');
                  void memberships.reload();
                }}
              />
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
