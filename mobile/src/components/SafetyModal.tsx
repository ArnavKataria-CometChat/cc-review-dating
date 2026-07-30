/**
 * Report / block action sheet for a target member.
 * Cross-platform (Modal, not iOS-only Alert.prompt). Reporting picks a reason;
 * blocking is a single confirm — the backend revokes any match on block.
 */
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '../api/client';
import { Button } from './ui';
import { colors, font, radius, spacing } from '../theme';

const REASONS = [
  'Inappropriate photos',
  'Harassment or hate',
  'Spam or scam',
  'Fake profile',
  'Underage',
  'Other',
];

export function SafetyModal({
  visible,
  targetUserId,
  targetName,
  onClose,
  onBlocked,
}: {
  visible: boolean;
  targetUserId: number;
  targetName: string;
  onClose: () => void;
  onBlocked?: () => void;
}) {
  const [mode, setMode] = useState<'menu' | 'report'>('menu');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setMode('menu');
    setBusy(false);
    setNotice(null);
    setError(null);
  }

  function close() {
    reset();
    onClose();
  }

  async function submitReport(reason: string) {
    setBusy(true);
    setError(null);
    try {
      await api.report(targetUserId, reason);
      setNotice(`Report filed. Our moderators will review it.`);
      setMode('menu');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not file report');
    } finally {
      setBusy(false);
    }
  }

  async function submitBlock() {
    setBusy(true);
    setError(null);
    try {
      await api.block(targetUserId);
      onBlocked?.();
      close();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not block');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>
          {mode === 'report' ? `Report ${targetName}` : targetName}
        </Text>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {mode === 'menu' ? (
          <View style={{ gap: spacing.sm }}>
            <Button title="Report" variant="secondary" onPress={() => setMode('report')} />
            <Button
              title="Block (revokes any match)"
              variant="danger"
              loading={busy}
              onPress={submitBlock}
            />
            <Button title="Cancel" variant="ghost" onPress={close} />
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {REASONS.map((r) => (
              <Pressable
                key={r}
                disabled={busy}
                onPress={() => submitReport(r)}
                style={({ pressed }) => [styles.reasonRow, pressed && { opacity: 0.85 }]}
              >
                <Text style={styles.reasonText}>{r}</Text>
              </Pressable>
            ))}
            <Button title="Back" variant="ghost" onPress={() => setMode('menu')} />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
  },
  title: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  notice: { color: colors.success, fontSize: font.small },
  error: { color: colors.danger, fontSize: font.small },
  reasonRow: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  reasonText: { fontSize: font.body, color: colors.text },
});
