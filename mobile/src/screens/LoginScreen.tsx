import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { api, ApiError } from '../api/client';
import { Badge, Button, Card, Field } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../auth/AuthContext';
import { colors, font, spacing } from '../theme';
import { APP_NAME } from '../config';
import type { Role } from '../api/types';
import { roleTone } from '../utils/format';

const ROLE_ORDER: Role[] = ['member', 'moderator', 'support', 'admin'];

export function LoginScreen() {
  const { login } = useAuth();
  const meta = useAsync(() => api.root(), []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const demoPassword = meta.data?.demo_password ?? '';

  async function submit(overrideEmail?: string, overridePassword?: string) {
    const e = overrideEmail ?? email;
    const p = overridePassword ?? password;
    if (!e || !p) {
      setError('Enter an email and password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await login(e, p);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  function pickDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    void submit(demoEmail, demoPassword);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.logo}>✦</Text>
          <Text style={styles.title}>{APP_NAME}</Text>
          <Text style={styles.subtitle}>Meet your match. Chat unlocks when it's mutual.</Text>
        </View>

        <Card>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
            placeholder="you@example.com"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button title="Sign in" onPress={() => submit()} loading={submitting} />
        </Card>

        <Text style={styles.demoHeading}>Demo accounts</Text>
        <Text style={styles.demoHint}>
          Tap a role to sign in instantly
          {demoPassword ? ` · shared password: ${demoPassword}` : ''}.
        </Text>

        {meta.loading ? (
          <Text style={styles.demoHint}>Loading demo logins…</Text>
        ) : meta.error ? (
          <Text style={styles.error}>{meta.error}</Text>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {ROLE_ORDER.map((role) => {
              const demoEmail = meta.data?.demo_logins?.[role];
              if (!demoEmail) return null;
              return (
                <Pressable
                  key={role}
                  onPress={() => pickDemo(demoEmail)}
                  disabled={submitting}
                  style={({ pressed }) => [styles.demoRow, pressed && { opacity: 0.85 }]}
                >
                  {/* No avatar image by design — a demo login card must not read as a real person. */}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.demoEmail}>{demoEmail}</Text>
                    <Text style={styles.demoRoleText}>Sign in as {role}</Text>
                  </View>
                  <Badge label={role} tone={roleTone(role)} />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, gap: spacing.md, paddingTop: spacing.xxl * 2 },
  header: { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.lg },
  logo: { fontSize: 48, color: colors.primary },
  title: { fontSize: font.h1, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: font.body, color: colors.textMuted, textAlign: 'center' },
  error: { color: colors.danger, fontSize: font.small },
  demoHeading: {
    fontSize: font.h3,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.lg,
  },
  demoHint: { fontSize: font.small, color: colors.textMuted },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
  },
  demoEmail: { fontSize: font.body, fontWeight: '600', color: colors.text },
  demoRoleText: { fontSize: font.small, color: colors.textMuted },
});
