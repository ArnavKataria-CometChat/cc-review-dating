import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { api } from '../../api/client';
import type { Report } from '../../api/types';
import { Badge, Card, Empty, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync, useReloadOnFocus } from '../../hooks/useAsync';
import { colors, font, spacing } from '../../theme';
import { formatDate, reportStatusTone } from '../../utils/format';
import type { SupportStackProps } from '../../navigation/types';

export function SupportQueueScreen({ navigation }: SupportStackProps<'SupportQueue'>) {
  const queue = useAsync(() => api.supportQueue(), []);
  useReloadOnFocus(queue.reload);

  return (
    <Screen style={{ paddingHorizontal: spacing.lg }}>
      <Text style={styles.heading}>Help queue</Text>
      <Text style={styles.sub}>Reports in review or escalated — where support assists.</Text>
      {queue.loading ? (
        <Loading />
      ) : queue.error ? (
        <ErrorState message={queue.error} onRetry={queue.reload} />
      ) : (
        <FlatList
          data={queue.data ?? []}
          keyExtractor={(r) => String(r.id)}
          contentContainerStyle={{ gap: spacing.md, paddingVertical: spacing.md, paddingBottom: spacing.xl }}
          ListEmptyComponent={<Empty title="Queue clear" subtitle="No reports need support right now." />}
          renderItem={({ item }) => (
            <SupportRow
              report={item}
              onPress={() => navigation.navigate('AccountView', { userId: item.target_user_id })}
            />
          )}
        />
      )}
    </Screen>
  );
}

function SupportRow({ report, onPress }: { report: Report; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ gap: spacing.sm }}>
      <View style={styles.top}>
        <Text style={styles.reason}>{report.reason}</Text>
        <Badge label={report.status} tone={reportStatusTone(report.status)} />
      </View>
      <Text style={styles.meta}>
        Report #{report.id} · account #{report.target_user_id}
      </Text>
      <Text style={styles.meta}>Filed {formatDate(report.created_at)}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: font.h1, fontWeight: '800', color: colors.text, marginTop: spacing.md },
  sub: { fontSize: font.small, color: colors.textMuted, marginBottom: spacing.sm },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  reason: { fontSize: font.h3, fontWeight: '700', color: colors.text, flexShrink: 1 },
  meta: { fontSize: font.small, color: colors.textMuted },
});
