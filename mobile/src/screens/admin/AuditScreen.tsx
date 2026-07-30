import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { api } from '../../api/client';
import type { AuditEntry } from '../../api/types';
import { Card, Empty, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync, useReloadOnFocus } from '../../hooks/useAsync';
import { colors, font, spacing } from '../../theme';
import { formatDate } from '../../utils/format';

export function AuditScreen() {
  const audit = useAsync(() => api.adminAudit(), []);
  useReloadOnFocus(audit.reload);

  return (
    <Screen style={{ paddingHorizontal: spacing.lg }}>
      <Text style={styles.heading}>Audit log</Text>
      {audit.loading ? (
        <Loading />
      ) : audit.error ? (
        <ErrorState message={audit.error} onRetry={audit.reload} />
      ) : (
        <FlatList
          data={audit.data ?? []}
          keyExtractor={(e) => String(e.id)}
          contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.md, paddingBottom: spacing.xl }}
          ListEmptyComponent={<Empty title="No audit entries" />}
          renderItem={({ item }) => <AuditRow entry={item} />}
        />
      )}
    </Screen>
  );
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  return (
    <Card style={{ gap: spacing.xs }}>
      <View style={styles.top}>
        <Text style={styles.action}>{entry.action}</Text>
        <Text style={styles.date}>{formatDate(entry.created_at)}</Text>
      </View>
      <Text style={styles.meta}>
        actor #{entry.actor_id} → {entry.target}
      </Text>
      {entry.detail ? <Text style={styles.detail}>{entry.detail}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: font.h1, fontWeight: '800', color: colors.text, marginVertical: spacing.md },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  action: { fontSize: font.body, fontWeight: '700', color: colors.text },
  date: { fontSize: font.tiny, color: colors.textMuted },
  meta: { fontSize: font.small, color: colors.textMuted },
  detail: { fontSize: font.small, color: colors.text },
});
