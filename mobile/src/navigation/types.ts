/** Navigation param lists — one per role's stack, kept type-safe end to end. */
import type { CompositeScreenProps, NavigationProp } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/**
 * Phase B (CometChat): shared chat routes present in EVERY role's stack so the
 * Chats inbox + a conversation thread are reachable from any dashboard. A
 * conversation is opened by UID (1:1 member↔member) or GUID (staff report group).
 */
export type ConversationParams = { uid?: string; guid?: string; title: string };
/** `hideKitHeader` is set when a native nav header already frames the list (staff stacks). */
export type ChatsParams = { hideKitHeader?: boolean } | undefined;
export type ChatStackParamList = {
  Chats: ChatsParams;
  Conversation: ConversationParams;
};

// ---- Member ----
export type MemberTabParamList = {
  Discover: undefined;
  Matches: undefined;
  // Phase B: the Chats inbox is a first-class bottom tab.
  Chats: undefined;
  Profile: undefined;
};

export type MemberStackParamList = {
  Tabs: undefined;
  MatchDetail: { matchId: number };
  EditProfile: undefined;
  Conversation: ConversationParams;
};

// ---- Moderator ----
export type ModeratorStackParamList = {
  ReportQueue: undefined;
  MemberDetail: { userId: number; reportId?: number };
  PhotoReview: undefined;
} & ChatStackParamList;

// ---- Support ----
export type SupportStackParamList = {
  SupportQueue: undefined;
  AccountView: { userId: number };
} & ChatStackParamList;

// ---- Admin ----
export type AdminStackParamList = {
  AdminHome: undefined;
  Staff: undefined;
  Audit: undefined;
} & ChatStackParamList;

/** Navigation handle usable from the shared chat screens (present in every stack). */
export type ChatNavigation = NavigationProp<ChatStackParamList>;

export type MemberStackProps<T extends keyof MemberStackParamList> = NativeStackScreenProps<
  MemberStackParamList,
  T
>;

/** Tab screens can also drive the parent member stack (MatchDetail, EditProfile). */
export type MemberTabScreenProps<T extends keyof MemberTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<MemberTabParamList, T>,
  NativeStackScreenProps<MemberStackParamList>
>;
export type ModeratorStackProps<T extends keyof ModeratorStackParamList> =
  NativeStackScreenProps<ModeratorStackParamList, T>;
export type SupportStackProps<T extends keyof SupportStackParamList> = NativeStackScreenProps<
  SupportStackParamList,
  T
>;
export type AdminStackProps<T extends keyof AdminStackParamList> = NativeStackScreenProps<
  AdminStackParamList,
  T
>;
