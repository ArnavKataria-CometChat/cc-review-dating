import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '../../api/client';
import type { Report, ReportStatus } from '../../api/types';
import { Badge, Card, Empty, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync, useReloadOnFocus } from '../../hooks/useAsync';
import { colors, font, radius, spacing } from '../../theme';
import { formatDate, reportStatusTone } from '../../utils/format';
import type { ModeratorStackProps } from '../../navigation/types';

const FILTERS: (ReportStatus | 'all')[] = [
  'all',
  'open',
  'reviewing',
  'escalated',
  'resolved',
  'dismissed',
];

export function ReportQueueScreen({ navigation }: ModeratorStackProps<'ReportQueue'>) {
  const [filter, setFilter] = useState<ReportStatus | 'all'>('all');
  const reports = useAsync(
    () => api.moderationReports(filter === 'all' ? undefined : filter),
    [filter],
  );
  useReloadOnFocus(reports.reload);

  return (
    <Screen style={{ paddingHorizontal: spacing.lg }}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Report queue</Text>
        <Pressable onPress={() => navigation.navigate('PhotoReview')} hitSlop={8}>
          <Text style={styles.link}>Photo review ›</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{f}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {reports.loading ? (
        <Loading />
      ) : reports.error ? (
        <ErrorState message={reports.error} onRetry={reports.reload} />
      ) : (
        <FlatList
          data={reports.data ?? []}
          keyExtractor={(r) => String(r.id)}
          contentContainerStyle={{ gap: spacing.md, paddingVertical: spacing.md, paddingBottom: spacing.xl }}
          ListEmptyComponent={<Empty title="No reports" subtitle="Nothing matches this filter." />}
          renderItem={({ item }) => (
            <ReportCard
              report={item}
              onPress={() =>
                navigation.navigate('MemberDetail', {
                  userId: item.target_user_id,
                  reportId: item.id,
                })
              }
            />
          )}
        />
      )}
    </Screen>
  );
}

function ReportCard({ report, onPress }: { report: Report; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ gap: spacing.sm }}>
      <View style={styles.cardTop}>
        <Text style={styles.reason}>{report.reason}</Text>
        <Badge label={report.status} tone={reportStatusTone(report.status)} />
      </View>
      <Text style={styles.meta}>
        Report #{report.id} · target user #{report.target_user_id} · reporter #{report.reporter_id}
      </Text>
      {report.evidence_ref ? <Text style={styles.meta}>Evidence: {report.evidence_ref}</Text> : null}
      <Text style={styles.meta}>Filed {formatDate(report.created_at)}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: spacing.md,
  },
  heading: { fontSize: font.h1, fontWeight: '800', color: colors.text },
  link: { color: colors.moderator, fontWeight: '700', fontSize: font.small },
  filterRow: { gap: spacing.sm, paddingRight: spacing.lg },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    height: 36,
  },
  filterChipActive: { backgroundColor: colors.moderator, borderColor: colors.moderator },
  filterText: { color: colors.textMuted, fontWeight: '600', textTransform: 'capitalize', fontSize: font.small },
  filterTextActive: { color: '#fff' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  reason: { fontSize: font.h3, fontWeight: '700', color: colors.text, flexShrink: 1 },
  meta: { fontSize: font.small, color: colors.textMuted },
});
