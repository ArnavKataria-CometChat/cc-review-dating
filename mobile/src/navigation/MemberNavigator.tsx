import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { DiscoverScreen } from '../screens/member/DiscoverScreen';
import { MatchesScreen } from '../screens/member/MatchesScreen';
import { ProfileScreen } from '../screens/member/ProfileScreen';
import { MatchDetailScreen } from '../screens/member/MatchDetailScreen';
import { EditProfileScreen } from '../screens/member/EditProfileScreen';
import { ChatsScreen } from '../screens/chat/ChatsScreen';
import { ConversationScreen } from '../screens/chat/ConversationScreen';
import { colors } from '../theme';
import type { MemberStackParamList, MemberTabParamList } from './types';

const Tab = createBottomTabNavigator<MemberTabParamList>();
const Stack = createNativeStackNavigator<MemberStackParamList>();

/**
 * Primary member navigation. A bottom tab bar with Discover / Matches / Profile.
 *
 * ── Phase B seam ──────────────────────────────────────────────────────────
 * This tab bar is the extensible primary nav the spec asks for. Adding chat in
 * Phase B is a one-liner here: register a `Chats` tab (e.g. between Matches and
 * Profile) pointing at the new ChatsScreen — nothing else needs to change.
 */
function MemberTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { borderTopColor: colors.border },
      }}
    >
      <Tab.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon glyph="🔥" color={color} /> }}
      />
      <Tab.Screen
        name="Matches"
        component={MatchesScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon glyph="💞" color={color} /> }}
      />
      <Tab.Screen
        name="Chats"
        component={ChatsScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon glyph="💬" color={color} /> }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon glyph="👤" color={color} /> }}
      />
    </Tab.Navigator>
  );
}

function TabIcon({ glyph, color }: { glyph: string; color: string }) {
  return <Text style={{ fontSize: 20, color }}>{glyph}</Text>;
}

export function MemberNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="Tabs" component={MemberTabs} options={{ headerShown: false }} />
      <Stack.Screen name="MatchDetail" component={MatchDetailScreen} options={{ title: 'Match' }} />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{ title: 'Edit profile' }}
      />
      {/* Phase B: a matched member opens the 1:1 thread here (from the inbox or MatchDetail). */}
      <Stack.Screen name="Conversation" component={ConversationScreen} options={{ title: 'Chat' }} />
    </Stack.Navigator>
  );
}
