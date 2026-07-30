import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '../../api/client';
import { Button, Card, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync, useReloadOnFocus } from '../../hooks/useAsync';
import { useAuth } from '../../auth/AuthContext';
import { colors, font, spacing } from '../../theme';
import type { AdminStackProps } from '../../navigation/types';

export function AdminHomeScreen({ navigation }: AdminStackProps<'AdminHome'>) {
  const { logout } = useAuth();
  const settings = useAsync(() => api.adminSettings(), []);
  useReloadOnFocus(settings.reload);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap}>
        <Text style={styles.heading}>Admin</Text>

        {settings.loading ? (
          <Loading />
        ) : settings.error ? (
          <ErrorState message={settings.error} onRetry={settings.reload} />
        ) : settings.data ? (
          <>
            <Card>
              <Text style={styles.sectionTitle}>Platform settings</Text>
              <Row label="App" value={settings.data.app_name} />
              <Row label="Environment" value={settings.data.environment} />
            </Card>
            <View style={styles.statsRow}>
              <Stat label="Users" value={settings.data.total_users} />
              <Stat label="Matches" value={settings.data.total_matches} />
              <Stat label="Open reports" value={settings.data.open_reports} />
            </View>
          </>
        ) : null}

        <Card>
          <Text style={styles.sectionTitle}>Manage</Text>
          <Button title="Staff & roles" variant="secondary" onPress={() => navigation.navigate('Staff')} />
          <Button title="Audit log" variant="secondary" onPress={() => navigation.navigate('Audit')} />
        </Card>

        <Button title="Sign out" variant="ghost" onPress={() => void logout()} />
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

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.lg },
  heading: { fontSize: font.h1, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  sectionTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  rowLabel: { fontSize: font.body, color: colors.textMuted },
  rowValue: { fontSize: font.body, color: colors.text, fontWeight: '600', textTransform: 'capitalize' },
  statsRow: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1, alignItems: 'center', gap: spacing.xs },
  statValue: { fontSize: font.h1, fontWeight: '800', color: colors.admin },
  statLabel: { fontSize: font.small, color: colors.textMuted, textAlign: 'center' },
});
