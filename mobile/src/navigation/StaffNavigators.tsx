import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ReportQueueScreen } from '../screens/moderator/ReportQueueScreen';
import { MemberDetailScreen } from '../screens/moderator/MemberDetailScreen';
import { PhotoReviewScreen } from '../screens/moderator/PhotoReviewScreen';
import { SupportQueueScreen } from '../screens/support/SupportQueueScreen';
import { AccountViewScreen } from '../screens/support/AccountViewScreen';
import { AdminHomeScreen } from '../screens/admin/AdminHomeScreen';
import { StaffScreen } from '../screens/admin/StaffScreen';
import { AuditScreen } from '../screens/admin/AuditScreen';
import { ChatsScreen } from '../screens/chat/ChatsScreen';
import { ConversationScreen } from '../screens/chat/ConversationScreen';
import { useAuth } from '../auth/AuthContext';
import { colors, font, spacing } from '../theme';
import type {
  AdminStackParamList,
  ChatNavigation,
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

/**
 * Phase B: the always-visible "Chats" affordance on every staff dashboard's app
 * bar — one tap to the report-escalation group inbox. Same one-tap placement the
 * member role gets as a bottom tab.
 */
function ChatsButton() {
  const navigation = useNavigation<ChatNavigation>();
  return (
    <Pressable onPress={() => navigation.navigate('Chats')} hitSlop={8}>
      <Text style={{ color: colors.primary, fontWeight: '700', fontSize: font.small }}>
        💬 Chats
      </Text>
    </Pressable>
  );
}

/** Home-screen header right: Chats + Sign out. */
function HomeHeaderRight() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <ChatsButton />
      <SignOutButton />
    </View>
  );
}

const commonScreenOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
  headerRight: () => <SignOutButton />,
} as const;

/** Options for the pushed staff chat screens (native header frames the kit list). */
const chatScreenOptions = { headerRight: undefined } as const;

export function ModeratorNavigator() {
  return (
    <Moderator.Navigator screenOptions={commonScreenOptions}>
      <Moderator.Screen
        name="ReportQueue"
        component={ReportQueueScreen}
        options={{ title: 'Moderation', headerRight: () => <HomeHeaderRight /> }}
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
      <Moderator.Screen
        name="Chats"
        component={ChatsScreen}
        initialParams={{ hideKitHeader: true }}
        options={{ title: 'Chats', ...chatScreenOptions }}
      />
      <Moderator.Screen
        name="Conversation"
        component={ConversationScreen}
        options={{ title: 'Chat', ...chatScreenOptions }}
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
        options={{ title: 'Support', headerRight: () => <HomeHeaderRight /> }}
      />
      <Support.Screen
        name="AccountView"
        component={AccountViewScreen}
        options={{ title: 'Account', headerRight: undefined }}
      />
      <Support.Screen
        name="Chats"
        component={ChatsScreen}
        initialParams={{ hideKitHeader: true }}
        options={{ title: 'Chats', ...chatScreenOptions }}
      />
      <Support.Screen
        name="Conversation"
        component={ConversationScreen}
        options={{ title: 'Chat', ...chatScreenOptions }}
      />
    </Support.Navigator>
  );
}

export function AdminNavigator() {
  return (
    <Admin.Navigator screenOptions={commonScreenOptions}>
      <Admin.Screen
        name="AdminHome"
        component={AdminHomeScreen}
        options={{ title: 'Admin', headerRight: () => <HomeHeaderRight /> }}
      />
      <Admin.Screen name="Staff" component={StaffScreen} options={{ title: 'Staff', headerRight: undefined }} />
      <Admin.Screen name="Audit" component={AuditScreen} options={{ title: 'Audit', headerRight: undefined }} />
      <Admin.Screen
        name="Chats"
        component={ChatsScreen}
        initialParams={{ hideKitHeader: true }}
        options={{ title: 'Chats', ...chatScreenOptions }}
      />
      <Admin.Screen
        name="Conversation"
        component={ConversationScreen}
        options={{ title: 'Chat', ...chatScreenOptions }}
      />
    </Admin.Navigator>
  );
}
