import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { api } from '../../api/client';
import type { Match } from '../../api/types';
import { Avatar } from '../../components/Avatar';
import { Badge, Card, Empty, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync, useReloadOnFocus } from '../../hooks/useAsync';
import { colors, font, spacing } from '../../theme';
import { formatDate } from '../../utils/format';
import type { MemberTabScreenProps } from '../../navigation/types';

export function MatchesScreen({ navigation }: MemberTabScreenProps<'Matches'>) {
  const matches = useAsync(() => api.matches(), []);
  useReloadOnFocus(matches.reload);

  if (matches.loading) return <Screen><Loading label="Loading your matches…" /></Screen>;
  if (matches.error)
    return (
      <Screen>
        <ErrorState message={matches.error} onRetry={matches.reload} />
      </Screen>
    );

  const data = matches.data ?? [];

  return (
    <Screen style={{ paddingHorizontal: spacing.lg }}>
      <Text style={styles.heading}>Matches</Text>
      <FlatList
        data={data}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
        ListEmptyComponent={
          <Empty title="No matches yet" subtitle="Like people in Discover — mutual likes appear here." />
        }
        renderItem={({ item }) => <MatchRow match={item} onPress={() => navigation.navigate('MatchDetail', { matchId: item.id })} />}
      />
    </Screen>
  );
}

function MatchRow({ match, onPress }: { match: Match; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={styles.row}>
      <Avatar name={match.other_display_name} size={52} />
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{match.other_display_name}</Text>
        <Text style={styles.sub}>Matched {formatDate(match.created_at)}</Text>
      </View>
      {match.chat_unlocked ? (
        <Badge label="Chat ready" tone="success" />
      ) : (
        <Badge label={match.active ? 'Locked' : 'Inactive'} tone="neutral" />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: font.h1, fontWeight: '800', color: colors.text, marginVertical: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  sub: { fontSize: font.small, color: colors.textMuted },
});
