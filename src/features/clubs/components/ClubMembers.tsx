import { Text, View } from 'react-native';

import { ClubButton } from './ClubControls';
import { clubStyles as styles } from './clubStyles';
import { confirmDestructive } from '../../../lib/confirmDestructive';
import {
  useApproveJoinRequest,
  useChangeMemberRole,
  useChangeMemberStatus,
  useClubMembers,
  useRejectJoinRequest,
  useRemoveClubMember,
} from '../hooks';
import type { ClubMembership, ClubRole, MemberRoleChange } from '../types';

export function ClubMembers({
  clubId,
  actorId,
  actorRole,
  onChanged,
}: {
  clubId: string;
  actorId: string;
  actorRole: ClubRole;
  onChanged: () => void;
}) {
  const members = useClubMembers(clubId);
  const approve = useApproveJoinRequest();
  const reject = useRejectJoinRequest();
  const role = useChangeMemberRole();
  const status = useChangeMemberStatus();
  const remove = useRemoveClubMember();
  const saving = approve.saving || reject.saving || role.saving || status.saving || remove.saving;
  const actionError = approve.error || reject.error || role.error || status.error || remove.error;

  async function complete(operation: Promise<unknown>) {
    const result = await operation;
    if (result !== null) {
      await members.reload();
      onChanged();
    }
  }

  function confirm(title: string, message: string, operation: () => Promise<unknown>) {
    confirmDestructive({
      title,
      message,
      confirmLabel: 'Confirm',
      onConfirm: () => void complete(operation()),
    });
  }

  function renderMember(member: ClubMembership) {
    const isSelf = member.userId === actorId;
    const mayManage =
      member.role !== 'owner' && (actorRole === 'owner' || member.role === 'member');
    const canChangeOwnOwner = isSelf && actorRole === 'owner';
    const name = member.member?.displayName || member.member?.username || 'Club member';
    const setRole = (next: MemberRoleChange) =>
      confirm('Change role?', `Change ${name}'s role to ${next}?`, () =>
        role.submit({ membershipId: member.id, role: next }),
      );
    return (
      <View key={member.id} style={styles.card}>
        <Text style={styles.heading}>
          {name}
          {isSelf ? ' (you)' : ''}
        </Text>
        <Text style={styles.muted}>
          {member.role} · {member.status}
        </Text>
        {member.status === 'pending' && mayManage ? (
          <View style={styles.row}>
            <ClubButton
              disabled={saving}
              label="Approve"
              onPress={() => void complete(approve.submit(member.id))}
            />
            <ClubButton
              disabled={saving}
              label="Reject"
              onPress={() =>
                confirm('Reject request?', `Reject ${name}'s request?`, () =>
                  reject.submit(member.id),
                )
              }
              secondary
            />
          </View>
        ) : null}
        {member.status !== 'pending' && (mayManage || canChangeOwnOwner) ? (
          <View style={styles.row}>
            <ClubButton
              disabled={saving}
              label={member.status === 'active' ? 'Suspend' : 'Restore'}
              onPress={() =>
                confirm(
                  'Change status?',
                  canChangeOwnOwner
                    ? 'This requires another active owner.'
                    : `Change ${name}'s membership status?`,
                  () =>
                    status.submit({
                      membershipId: member.id,
                      status: member.status === 'active' ? 'suspended' : 'active',
                    }),
                )
              }
              secondary
            />
            {actorRole === 'owner' && member.status === 'active' ? (
              <>
                {member.role !== 'member' ? (
                  <ClubButton
                    disabled={saving}
                    label="Make member"
                    onPress={() => setRole('member')}
                    secondary
                  />
                ) : null}
                {member.role !== 'admin' ? (
                  <ClubButton
                    disabled={saving}
                    label="Make admin"
                    onPress={() => setRole('admin')}
                    secondary
                  />
                ) : null}
                {member.role !== 'owner' ? (
                  <ClubButton
                    disabled={saving}
                    label="Make owner"
                    onPress={() => setRole('owner')}
                    secondary
                  />
                ) : null}
              </>
            ) : null}
            {mayManage && !isSelf ? (
              <ClubButton
                disabled={saving}
                label="Remove member"
                onPress={() =>
                  confirm('Remove member?', `Remove ${name} from the club?`, () =>
                    remove.submit(member.id),
                  )
                }
                secondary
              />
            ) : null}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.content}>
      <Text accessibilityRole="header" style={styles.heading}>
        Members and requests
      </Text>
      {members.loading ? <Text style={styles.muted}>Loading members…</Text> : null}
      {members.error || actionError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {members.error || actionError}
        </Text>
      ) : null}
      {members.error ? (
        <ClubButton label="Retry members" onPress={() => void members.reload()} secondary />
      ) : null}
      {!members.loading && !members.error && !members.items.length ? (
        <Text style={styles.muted}>No members found.</Text>
      ) : null}
      {members.items.map(renderMember)}
      {members.hasMore ? (
        <ClubButton
          disabled={members.loadingMore}
          label={members.loadingMore ? 'Loading…' : 'Load more members'}
          onPress={() => void members.loadMore()}
          secondary
        />
      ) : null}
    </View>
  );
}
