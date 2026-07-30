import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '../../api/client';
import { Avatar } from '../../components/Avatar';
import { Badge, Card, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { colors, font, spacing } from '../../theme';
import { roleTone, userStatusTone } from '../../utils/format';
import type { SupportStackProps } from '../../navigation/types';

export function AccountViewScreen({ route }: SupportStackProps<'AccountView'>) {
  const { userId } = route.params;
  const account = useAsync(() => api.supportAccount(userId), [userId]);

  if (account.loading) return <Screen><Loading /></Screen>;
  if (account.error || !account.data)
    return (
      <Screen>
        <ErrorState message={account.error ?? 'Not found'} onRetry={account.reload} />
      </Screen>
    );

  const a = account.data;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.header}>
          <Avatar name={a.name} size={88} />
          <Text style={styles.name}>{a.name}</Text>
          <View style={styles.badges}>
            <Badge label={a.role} tone={roleTone(a.role)} />
            <Badge label={a.status} tone={userStatusTone(a.status)} />
          </View>
        </View>

        <Card>
          <Text style={styles.sectionTitle}>Account</Text>
          <Row label="User ID" value={`#${a.id}`} />
          <Row label="Email" value={a.email} />
          <Row label="Role" value={a.role} />
          <Row label="Status" value={a.status} />
          <Text style={styles.note}>
            Limited view — identity and status only. Support cannot see swipe history or private
            content.
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.lg },
  header: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  name: { fontSize: font.h1, fontWeight: '800', color: colors.text },
  badges: { flexDirection: 'row', gap: spacing.sm },
  sectionTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  rowLabel: { fontSize: font.body, color: colors.textMuted },
  rowValue: { fontSize: font.body, color: colors.text, fontWeight: '600', textTransform: 'capitalize' },
  note: { fontSize: font.tiny, color: colors.textMuted, fontStyle: 'italic', marginTop: spacing.sm },
});
