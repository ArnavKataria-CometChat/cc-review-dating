import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { Badge, Button, Card, Chip, Empty, Screen } from '../../components/ui';
import { useAuth } from '../../auth/AuthContext';
import { colors, font, spacing } from '../../theme';
import { prefChips, roleTone, userStatusTone } from '../../utils/format';
import type { MemberTabScreenProps } from '../../navigation/types';

export function ProfileScreen({ navigation }: MemberTabScreenProps<'Profile'>) {
  const { user, logout } = useAuth();
  if (!user) return null;
  const profile = user.profile;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.header}>
          {/* No avatar image by design — initials only. */}
          <Avatar name={profile?.display_name ?? user.name} size={96} />
          <Text style={styles.name}>{profile?.display_name ?? user.name}</Text>
          <View style={styles.badges}>
            <Badge label={user.role} tone={roleTone(user.role)} />
            <Badge label={user.status} tone={userStatusTone(user.status)} />
          </View>
          <Text style={styles.email}>{user.email}</Text>
        </View>

        {profile ? (
          <Card>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.metaLine}>Age {profile.age}</Text>
            <Text style={styles.bio}>{profile.bio || 'No bio yet.'}</Text>
            {prefChips(profile.prefs).length > 0 ? (
              <View style={styles.chips}>
                {prefChips(profile.prefs).map((c) => (
                  <Chip key={c} label={c} />
                ))}
              </View>
            ) : null}
          </Card>
        ) : (
          <Card>
            <Empty title="No profile yet" subtitle="Set up your profile so you appear in Discover." />
          </Card>
        )}

        <Button
          title="Edit profile"
          variant="secondary"
          onPress={() => navigation.navigate('EditProfile')}
        />
        <Button title="Sign out" variant="ghost" onPress={() => void logout()} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.lg },
  header: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  name: { fontSize: font.h1, fontWeight: '800', color: colors.text },
  badges: { flexDirection: 'row', gap: spacing.sm },
  email: { fontSize: font.small, color: colors.textMuted },
  sectionTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  metaLine: { fontSize: font.body, color: colors.textMuted },
  bio: { fontSize: font.body, color: colors.text, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
});
