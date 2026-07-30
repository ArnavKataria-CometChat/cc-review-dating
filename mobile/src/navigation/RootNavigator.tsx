import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';

import { useAuth } from '../auth/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { Loading, Screen } from '../components/ui';
import { colors } from '../theme';
import { CometChatProvider } from '../cometchat/CometChatProvider';
import type { Me } from '../api/types';
import { MemberNavigator } from './MemberNavigator';
import { AdminNavigator, ModeratorNavigator, SupportNavigator } from './StaffNavigators';

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.primary },
};

/**
 * Top-level router. Auth-gated, then role-gated: the signed-in user's server
 * role (from `/users/me`) selects which navigator mounts. This is the client
 * half of RBAC — the backend independently guards every route, so a tampered
 * client still cannot reach data outside its role.
 */
export function RootNavigator() {
  const { initializing, user } = useAuth();

  return (
    <NavigationContainer theme={navTheme}>
      {initializing ? (
        <Screen>
          <Loading label="Loading…" />
        </Screen>
      ) : !user ? (
        <LoginScreen />
      ) : (
        // Log the signed-in user into CometChat (init + backend-token login) and
        // host the app-wide call overlays; keyed on the app user id.
        <CometChatProvider userId={user.id}>
          <RoleNavigator role={user.role} />
        </CometChatProvider>
      )}
    </NavigationContainer>
  );
}

function RoleNavigator({ role }: { role: Me['role'] }) {
  switch (role) {
    case 'moderator':
      return <ModeratorNavigator />;
    case 'support':
      return <SupportNavigator />;
    case 'admin':
      return <AdminNavigator />;
    case 'member':
    default:
      return <MemberNavigator />;
  }
}
