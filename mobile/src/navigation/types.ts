/** Navigation param lists — one per role's stack, kept type-safe end to end. */
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

// ---- Member ----
export type MemberTabParamList = {
  Discover: undefined;
  Matches: undefined;
  Profile: undefined;
  // Phase B: a `Chats: undefined` tab slots in here without reshaping anything.
};

export type MemberStackParamList = {
  Tabs: undefined;
  MatchDetail: { matchId: number };
  EditProfile: undefined;
};

// ---- Moderator ----
export type ModeratorStackParamList = {
  ReportQueue: undefined;
  MemberDetail: { userId: number; reportId?: number };
  PhotoReview: undefined;
};

// ---- Support ----
export type SupportStackParamList = {
  SupportQueue: undefined;
  AccountView: { userId: number };
};

// ---- Admin ----
export type AdminStackParamList = {
  AdminHome: undefined;
  Staff: undefined;
  Audit: undefined;
};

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
