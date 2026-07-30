import React from 'react';
import { Pressable, Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ReportQueueScreen } from '../screens/moderator/ReportQueueScreen';
import { MemberDetailScreen } from '../screens/moderator/MemberDetailScreen';
import { PhotoReviewScreen } from '../screens/moderator/PhotoReviewScreen';
import { SupportQueueScreen } from '../screens/support/SupportQueueScreen';
import { AccountViewScreen } from '../screens/support/AccountViewScreen';
import { AdminHomeScreen } from '../screens/admin/AdminHomeScreen';
import { StaffScreen } from '../screens/admin/StaffScreen';
import { AuditScreen } from '../screens/admin/AuditScreen';
import { useAuth } from '../auth/AuthContext';
import { colors, font } from '../theme';
import type {
  AdminStackParamList,
  ModeratorStackParamList,
  SupportStackParamList,
} from './types';

const Moderator = createNativeStackNavigator<ModeratorStackParamList>();
const Support = createNativeStackNavigator<SupportStackParamList>();
const Admin = createNativeStackNavigator<AdminStackParamList>();

/** A header "Sign out" button reused by staff stacks (they have no Profile tab). */
function SignOutButton() {
  const { logout } = useAuth();
  return (
    <Pressable onPress={() => void logout()} hitSlop={8}>
      <Text style={{ color: colors.primary, fontWeight: '700', fontSize: font.small }}>
        Sign out
      </Text>
    </Pressable>
  );
}

const commonScreenOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
  headerRight: () => <SignOutButton />,
} as const;

export function ModeratorNavigator() {
  return (
    <Moderator.Navigator screenOptions={commonScreenOptions}>
      <Moderator.Screen
        name="ReportQueue"
        component={ReportQueueScreen}
        options={{ title: 'Moderation' }}
      />
      <Moderator.Screen
        name="MemberDetail"
        component={MemberDetailScreen}
        options={{ title: 'Member', headerRight: undefined }}
      />
      <Moderator.Screen
        name="PhotoReview"
        component={PhotoReviewScreen}
        options={{ title: 'Photo review', headerRight: undefined }}
      />
    </Moderator.Navigator>
  );
}

export function SupportNavigator() {
  return (
    <Support.Navigator screenOptions={commonScreenOptions}>
      <Support.Screen
        name="SupportQueue"
        component={SupportQueueScreen}
        options={{ title: 'Support' }}
      />
      <Support.Screen
        name="AccountView"
        component={AccountViewScreen}
        options={{ title: 'Account', headerRight: undefined }}
      />
    </Support.Navigator>
  );
}

export function AdminNavigator() {
  return (
    <Admin.Navigator screenOptions={commonScreenOptions}>
      <Admin.Screen name="AdminHome" component={AdminHomeScreen} options={{ title: 'Admin' }} />
      <Admin.Screen name="Staff" component={StaffScreen} options={{ title: 'Staff', headerRight: undefined }} />
      <Admin.Screen name="Audit" component={AuditScreen} options={{ title: 'Audit', headerRight: undefined }} />
    </Admin.Navigator>
  );
}
