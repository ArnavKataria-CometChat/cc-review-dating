import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, ApiError } from '../../api/client';
import type { Prefs } from '../../api/types';
import { Button, Card, Field, Screen } from '../../components/ui';
import { useAuth } from '../../auth/AuthContext';
import { colors, font, radius, spacing } from '../../theme';
import type { MemberStackProps } from '../../navigation/types';

const SEEKING_OPTIONS = ['long-term', 'casual', 'friends-first'];

export function EditProfileScreen({ navigation }: MemberStackProps<'EditProfile'>) {
  const { user, refresh } = useAuth();
  const profile = user?.profile;

  const [displayName, setDisplayName] = useState(profile?.display_name ?? user?.name ?? '');
  const [age, setAge] = useState(profile ? String(profile.age) : '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [seeking, setSeeking] = useState<string>(
    (profile?.prefs?.seeking as string | undefined) ?? 'long-term',
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const ageNum = Number(age);
    if (!displayName.trim()) return setError('Display name is required.');
    if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 120)
      return setError('Age must be a whole number between 18 and 120.');

    setSaving(true);
    setError(null);
    const prefs: Prefs = { ...(profile?.prefs ?? {}), seeking };
    try {
      await api.updateProfile({
        display_name: displayName.trim(),
        age: ageNum,
        bio: bio.trim(),
        prefs,
      });
      await refresh();
      navigation.goBack();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save profile');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          <Card>
            <Field label="Display name" value={displayName} onChangeText={setDisplayName} />
            <Field
              label="Age"
              value={age}
              onChangeText={setAge}
              keyboardType="number-pad"
              maxLength={3}
            />
            <Field
              label="Bio"
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={4}
              style={styles.bioInput}
            />
            <View style={{ gap: spacing.xs }}>
              <Text style={styles.label}>Seeking</Text>
              <View style={styles.optionRow}>
                {SEEKING_OPTIONS.map((opt) => {
                  const active = seeking === opt;
                  return (
                    <Text
                      key={opt}
                      onPress={() => setSeeking(opt)}
                      style={[styles.option, active && styles.optionActive]}
                    >
                      {opt}
                    </Text>
                  );
                })}
              </View>
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </Card>
          <Button title="Save profile" onPress={save} loading={saving} />
          <Button title="Cancel" variant="ghost" onPress={() => navigation.goBack()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.md },
  bioInput: { minHeight: 96, textAlignVertical: 'top' },
  label: { fontSize: font.small, fontWeight: '600', color: colors.textMuted },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textMuted,
    fontSize: font.small,
    fontWeight: '600',
    overflow: 'hidden',
  },
  optionActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    color: colors.primaryDark,
  },
  error: { color: colors.danger, fontSize: font.small },
});
