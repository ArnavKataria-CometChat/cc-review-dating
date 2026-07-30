import React from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';

import { api } from '../../api/client';
import { Card, Empty, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync, useReloadOnFocus } from '../../hooks/useAsync';
import { colors, font, spacing } from '../../theme';

export function PhotoReviewScreen() {
  const pending = useAsync(() => api.photosPending(), []);
  useReloadOnFocus(pending.reload);

  return (
    <Screen style={{ paddingHorizontal: spacing.lg }}>
      <Text style={styles.heading}>Photo review</Text>
      {pending.loading ? (
        <Loading />
      ) : pending.error ? (
        <ErrorState message={pending.error} onRetry={pending.reload} />
      ) : (
        <FlatList
          data={pending.data ?? []}
          keyExtractor={(p, i) => `${p.display_name}-${i}`}
          contentContainerStyle={{ gap: spacing.md, paddingVertical: spacing.md }}
          ListEmptyComponent={
            <Empty
              title="Queue empty"
              subtitle="By design this app stores no people-photos, so there are no portraits to moderate. The queue exists for when user photo uploads ship."
            />
          }
          renderItem={({ item }) => (
            <Card>
              <Text style={styles.name}>{item.display_name}</Text>
              <Text style={styles.meta}>{item.photos.length} photo(s) pending</Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: font.h1, fontWeight: '800', color: colors.text, marginVertical: spacing.md },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  meta: { fontSize: font.small, color: colors.textMuted },
});
