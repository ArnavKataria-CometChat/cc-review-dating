import React, { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '../../api/client';
import type { Role, User } from '../../api/types';
import { Avatar } from '../../components/Avatar';
import { Badge, Card, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync, useReloadOnFocus } from '../../hooks/useAsync';
import { colors, font, radius, spacing } from '../../theme';
import { roleTone } from '../../utils/format';
import type { AdminStackProps } from '../../navigation/types';

const ROLES: Role[] = ['member', 'moderator', 'support', 'admin'];

export function StaffScreen(_props: AdminStackProps<'Staff'>) {
  const staff = useAsync(() => api.adminStaff(), []);
  useReloadOnFocus(staff.reload);
  const [savingId, setSavingId] = useState<number | null>(null);

  async function changeRole(user: User, role: Role) {
    if (role === user.role) return;
    setSavingId(user.id);
    try {
      await api.changeStaffRole(user.id, role);
      await staff.reload();
    } catch (e) {
      Alert.alert('Error', e instanceof ApiError ? e.message : 'Could not change role');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <Screen style={{ paddingHorizontal: spacing.lg }}>
      <Text style={styles.heading}>Staff & roles</Text>
      {staff.loading ? (
        <Loading />
      ) : staff.error ? (
        <ErrorState message={staff.error} onRetry={staff.reload} />
      ) : (
        <FlatList
          data={staff.data ?? []}
          keyExtractor={(u) => String(u.id)}
          contentContainerStyle={{ gap: spacing.md, paddingVertical: spacing.md, paddingBottom: spacing.xl }}
          renderItem={({ item }) => (
            <Card style={{ gap: spacing.md }}>
              <View style={styles.row}>
                <Avatar name={item.name} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.email}>{item.email}</Text>
                </View>
                <Badge label={item.role} tone={roleTone(item.role)} />
              </View>
              <View style={styles.roleRow}>
                {ROLES.map((r) => {
                  const active = r === item.role;
                  return (
                    <Pressable
                      key={r}
                      disabled={savingId === item.id}
                      onPress={() => changeRole(item, r)}
                      style={[styles.rolePill, active && styles.rolePillActive]}
                    >
                      <Text style={[styles.rolePillText, active && styles.rolePillTextActive]}>
                        {r}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: font.h1, fontWeight: '800', color: colors.text, marginVertical: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  email: { fontSize: font.small, color: colors.textMuted },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  rolePill: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  rolePillActive: { backgroundColor: colors.admin, borderColor: colors.admin },
  rolePillText: { fontSize: font.small, color: colors.textMuted, fontWeight: '600', textTransform: 'capitalize' },
  rolePillTextActive: { color: '#fff' },
});
