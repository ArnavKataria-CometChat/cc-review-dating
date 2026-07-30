import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '../../api/client';
import { Avatar } from '../../components/Avatar';
import { SafetyModal } from '../../components/SafetyModal';
import { Badge, Button, Card, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { colors, font, spacing } from '../../theme';
import { formatDate } from '../../utils/format';
import type { MemberStackProps } from '../../navigation/types';

export function MatchDetailScreen({ route, navigation }: MemberStackProps<'MatchDetail'>) {
  const { matchId } = route.params;
  const match = useAsync(() => api.match(matchId), [matchId]);
  const [safety, setSafety] = useState(false);
  const [busy, setBusy] = useState(false);

  if (match.loading) return <Screen><Loading /></Screen>;
  if (match.error || !match.data)
    return (
      <Screen>
        <ErrorState message={match.error ?? 'Match not found'} onRetry={match.reload} />
      </Screen>
    );

  const m = match.data;

  function openConversation() {
    // CometChat UID mirrors the app user id (see backend cometchat.uid_for).
    navigation.navigate('Conversation', {
      uid: String(m.other_user_id),
      title: m.other_display_name,
    });
  }

  function confirmUnmatch() {
    Alert.alert('Unmatch?', `This removes your match with ${m.other_display_name}. Chat and calls (Phase B) end too.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unmatch',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await api.unmatch(m.id);
            navigation.goBack();
          } catch (e) {
            Alert.alert('Error', e instanceof ApiError ? e.message : 'Could not unmatch');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.header}>
          <Avatar name={m.other_display_name} size={96} />
          <Text style={styles.name}>{m.other_display_name}</Text>
          <Text style={styles.sub}>Matched {formatDate(m.created_at)}</Text>
          {m.active ? (
            <Badge label="Active match" tone="success" />
          ) : (
            <Badge label="Match inactive" tone="neutral" />
          )}
        </View>

        {/* ── Phase B ──────────────────────────────────────────────────
            1:1 chat + the voice/video "video date" open here. Both open the
            same CometChat thread (the call buttons live on its header). Gated
            by the SAME match check the backend exposes as `chat_unlocked` — a
            block/unmatch revokes chat AND calling server-side. */}
        <Card>
          <Text style={styles.sectionTitle}>Conversation</Text>
          {m.chat_unlocked ? (
            <>
              <Text style={styles.muted}>
                You matched — say hi, or start a video date from the chat header.
              </Text>
              <View style={styles.ctaRow}>
                <Button
                  title="💬  Message"
                  variant="secondary"
                  onPress={openConversation}
                  style={{ flex: 1 }}
                />
                <Button
                  title="📹  Video date"
                  variant="secondary"
                  onPress={openConversation}
                  style={{ flex: 1 }}
                />
              </View>
            </>
          ) : (
            <Text style={styles.muted}>
              Chat is locked — it unlocks only on an active mutual match that neither person has
              blocked.
            </Text>
          )}
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Safety</Text>
          <Button title="Report / Block" variant="ghost" onPress={() => setSafety(true)} />
          <Button title="Unmatch" variant="danger" loading={busy} onPress={confirmUnmatch} />
        </Card>
      </ScrollView>

      {safety ? (
        <SafetyModal
          visible
          targetUserId={m.other_user_id}
          targetName={m.other_display_name}
          onClose={() => setSafety(false)}
          onBlocked={() => navigation.goBack()}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.lg },
  header: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  name: { fontSize: font.h1, fontWeight: '800', color: colors.text },
  sub: { fontSize: font.small, color: colors.textMuted },
  sectionTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  muted: { fontSize: font.body, color: colors.textMuted, lineHeight: 21 },
  ctaRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  phaseNote: { fontSize: font.tiny, color: colors.textMuted, fontStyle: 'italic', textAlign: 'center' },
});
