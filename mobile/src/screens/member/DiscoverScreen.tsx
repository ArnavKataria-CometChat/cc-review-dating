import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '../../api/client';
import type { DiscoveryCard, LikeKind } from '../../api/types';
import { Avatar } from '../../components/Avatar';
import { SafetyModal } from '../../components/SafetyModal';
import { Button, Card, Chip, Empty, ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync, useReloadOnFocus } from '../../hooks/useAsync';
import { colors, font, spacing } from '../../theme';
import { prefChips } from '../../utils/format';

export function DiscoverScreen() {
  const deck = useAsync(() => api.discovery(30), []);
  useReloadOnFocus(deck.reload);

  const [index, setIndex] = useState(0);
  const [acting, setActing] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [safetyFor, setSafetyFor] = useState<DiscoveryCard | null>(null);

  const cards = deck.data ?? [];
  const current = cards[index];

  async function act(kind: LikeKind) {
    if (!current || acting) return;
    setActing(true);
    setBanner(null);
    try {
      const res = await api.like(current.user_id, kind);
      if (res.matched) {
        setBanner(`💘 It's a match with ${current.display_name}!`);
      }
      setIndex((i) => i + 1);
    } catch (e) {
      setBanner(e instanceof ApiError ? e.message : 'Something went wrong');
    } finally {
      setActing(false);
    }
  }

  if (deck.loading) return <Screen><Loading label="Finding people near you…" /></Screen>;
  if (deck.error)
    return (
      <Screen>
        <ErrorState message={deck.error} onRetry={deck.reload} />
      </Screen>
    );

  return (
    <Screen style={styles.wrap}>
      <View style={styles.topbar}>
        <Text style={styles.heading}>Discover</Text>
        <Text style={styles.count}>
          {Math.min(index + 1, cards.length)} / {cards.length}
        </Text>
      </View>

      {banner ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{banner}</Text>
        </View>
      ) : null}

      {!current ? (
        <Empty
          title="You're all caught up"
          subtitle="No more people to review right now. Check back soon or reload."
        />
      ) : (
        <ScrollView contentContainerStyle={styles.cardScroll}>
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <Avatar name={current.display_name} size={72} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>
                  {current.display_name}, {current.age}
                </Text>
                <View style={styles.chips}>
                  {prefChips(current.prefs).map((c) => (
                    <Chip key={c} label={c} />
                  ))}
                </View>
              </View>
            </View>
            <Text style={styles.bio}>{current.bio}</Text>
            <Button
              title="Report / Block"
              variant="ghost"
              onPress={() => setSafetyFor(current)}
            />
          </Card>
        </ScrollView>
      )}

      {current ? (
        <View style={styles.actions}>
          <Button
            title="✕  Pass"
            variant="secondary"
            onPress={() => act('pass')}
            loading={acting}
            style={{ flex: 1 }}
          />
          <Button
            title="♥  Like"
            variant="primary"
            onPress={() => act('like')}
            loading={acting}
            style={{ flex: 1 }}
          />
        </View>
      ) : (
        <Button title="Reload deck" variant="secondary" onPress={() => { setIndex(0); deck.reload(); }} />
      )}

      {safetyFor ? (
        <SafetyModal
          visible
          targetUserId={safetyFor.user_id}
          targetName={safetyFor.display_name}
          onClose={() => setSafetyFor(null)}
          onBlocked={() => {
            setSafetyFor(null);
            setIndex((i) => i + 1);
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.md },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { fontSize: font.h1, fontWeight: '800', color: colors.text },
  count: { fontSize: font.small, color: colors.textMuted, fontWeight: '600' },
  banner: {
    backgroundColor: colors.primarySoft,
    borderRadius: 12,
    padding: spacing.md,
  },
  bannerText: { color: colors.primaryDark, fontWeight: '700', textAlign: 'center' },
  cardScroll: { flexGrow: 1, justifyContent: 'center' },
  card: { gap: spacing.md },
  cardHeader: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  name: { fontSize: font.h2, fontWeight: '800', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  bio: { fontSize: font.body, color: colors.text, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: spacing.md },
});
