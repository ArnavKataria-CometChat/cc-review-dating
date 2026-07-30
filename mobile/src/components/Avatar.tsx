/**
 * Name-derived initials avatar.
 *
 * By product design there are NO people-photos anywhere in this app (no stock
 * portraits of strangers). This component is the single fallback: it renders
 * initials on a deterministic colored disc. It intentionally has no `image`
 * prop — there is nothing to fall back *from*.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { avatarColor, initials } from '../theme';

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const bg = avatarColor(name);
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
      ]}
    >
      <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#FFFFFF', fontWeight: '700' },
});
