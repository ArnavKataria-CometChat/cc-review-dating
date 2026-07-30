import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '../../api/client';
import type { Me, ReportStatus } from '../../api/types';
import { Avatar } from '../../components/Avatar';
import { ReasonModal } from '../../components/ReasonModal';
import { Badge, Button, Card, Chip, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { colors, font, spacing } from '../../theme';
import { prefChips, roleTone, userStatusTone } from '../../utils/format';
import type { ModeratorStackProps } from '../../navigation/types';

// Statuses a moderator can transition a report to from this screen.
const NEXT_STATUSES: ReportStatus[] = ['reviewing', 'escalated', 'resolved', 'dismissed'];

export function MemberDetailScreen({ route }: ModeratorStackProps<'MemberDetail'>) {
  const { userId, reportId } = route.params;
  const member = useAsync<Me>(() => api.moderationMember(userId), [userId]);
  const [action, setAction] = useState<'warn' | 'suspend' | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);

  function flash(msg: string) {
    Alert.alert('Done', msg);
  }

  async function setReportStatus(status: ReportStatus) {
    if (!reportId) return;
    setStatusBusy(true);
    try {
      await api.setReportStatus(reportId, status);
      flash(
        status === 'escalated'
          ? 'Report escalated. Phase B opens a staff-only review group (moderator + support + admin).'
          : `Report marked ${status}.`,
      );
    } catch (e) {
      Alert.alert('Error', e instanceof ApiError ? e.message : 'Could not update report');
    } finally {
      setStatusBusy(false);
    }
  }

  async function applyAction(reason: string) {
    try {
      if (action === 'warn') await api.warnMember(userId, reason);
      if (action === 'suspend') await api.suspendMember(userId, reason);
      setAction(null);
      await member.reload();
      flash(`Member ${action === 'warn' ? 'warned' : 'suspended'}.`);
    } catch (e) {
      setAction(null);
      Alert.alert('Error', e instanceof ApiError ? e.message : 'Action failed');
    }
  }

  if (member.loading) return <Screen><Loading /></Screen>;
  if (member.error || !member.data)
    return (
      <Screen>
        <ErrorState message={member.error ?? 'Not found'} onRetry={member.reload} />
      </Screen>
    );

  const m = member.data;
  const profile = m.profile;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.header}>
          <Avatar name={profile?.display_name ?? m.name} size={88} />
          <Text style={styles.name}>{profile?.display_name ?? m.name}</Text>
          <View style={styles.badges}>
            <Badge label={m.role} tone={roleTone(m.role)} />
            <Badge label={m.status} tone={userStatusTone(m.status)} />
          </View>
          <Text style={styles.meta}>
            {m.email} · user #{m.id}
          </Text>
        </View>

        <Card>
          <Text style={styles.sectionTitle}>Profile</Text>
          {profile ? (
            <>
              <Text style={styles.meta}>Age {profile.age}</Text>
              <Text style={styles.bio}>{profile.bio || 'No bio.'}</Text>
              <View style={styles.chips}>
                {prefChips(profile.prefs).map((c) => (
                  <Chip key={c} label={c} />
                ))}
              </View>
              {/* Baseline carries no people-photos — nothing to review here. */}
              <Text style={styles.note}>No profile photos on file (people-photos disabled by design).</Text>
            </>
          ) : (
            <Text style={styles.meta}>This account has no member profile.</Text>
          )}
        </Card>

        {reportId ? (
          <Card>
            <Text style={styles.sectionTitle}>Report #{reportId}</Text>
            <Text style={styles.meta}>Set the report status:</Text>
            <View style={styles.statusRow}>
              {NEXT_STATUSES.map((s) => (
                <Button
                  key={s}
                  title={s}
                  variant={s === 'escalated' ? 'danger' : 'secondary'}
                  disabled={statusBusy}
                  onPress={() => setReportStatus(s)}
                  style={styles.statusBtn}
                />
              ))}
            </View>
          </Card>
        ) : null}

        <Card>
          <Text style={styles.sectionTitle}>Moderation actions</Text>
          <Button title="Warn member" variant="secondary" onPress={() => setAction('warn')} />
          <Button title="Suspend member" variant="danger" onPress={() => setAction('suspend')} />
        </Card>
      </ScrollView>

      <ReasonModal
        visible={action !== null}
        title={action === 'suspend' ? 'Suspend member' : 'Warn member'}
        confirmLabel={action === 'suspend' ? 'Suspend' : 'Warn'}
        danger={action === 'suspend'}
        onCancel={() => setAction(null)}
        onConfirm={applyAction}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.lg },
  header: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  name: { fontSize: font.h1, fontWeight: '800', color: colors.text },
  badges: { flexDirection: 'row', gap: spacing.sm },
  sectionTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  meta: { fontSize: font.small, color: colors.textMuted },
  bio: { fontSize: font.body, color: colors.text, lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  note: { fontSize: font.tiny, color: colors.textMuted, fontStyle: 'italic', marginTop: spacing.xs },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statusBtn: { flexGrow: 1, minWidth: '45%' },
});
