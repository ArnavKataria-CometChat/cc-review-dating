/**
 * A conversation thread (Phase B) — 1:1 OR group, chat + voice/video calling.
 *
 * Resolves the CometChat target from the route: a UID (1:1 member↔member match)
 * or a GUID (staff report-escalation group), then composes the kit's
 * header + message list + composer. The header renders the voice + video call
 * buttons for BOTH surfaces — a matched member can start a "video date"; staff
 * can voice/video-confer inside a report group.
 *
 * There is no client-side gating here: the backend only surfaces a 1:1
 * conversation while a Match is active (a block/unmatch revokes chat AND calling
 * both directions), and only staff are ever members of a report group. If the
 * target can't be resolved (e.g. the pair was just unmatched), the screen shows
 * an error rather than a thread.
 */
import React, { useLayoutEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { CometChat } from '@cometchat/chat-sdk-react-native';
import {
  CometChatMessageComposer,
  CometChatMessageHeader,
  CometChatMessageList,
} from '@cometchat/chat-uikit-react-native';

import { ErrorState, Loading, Screen } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useCometChat } from '../../cometchat/CometChatProvider';
import type { ChatNavigation, ConversationParams } from '../../navigation/types';

type Resolved = { user?: CometChat.User; group?: CometChat.Group };

export function ConversationScreen({ route }: { route: { params: ConversationParams } }) {
  const { uid, guid, title } = route.params;
  const navigation = useNavigation<ChatNavigation>();
  const { ready } = useCometChat();

  useLayoutEffect(() => {
    navigation.setOptions?.({ title });
  }, [navigation, title]);

  // Resolve the SDK entity once chat is connected. Keyed on uid/guid.
  const target = useAsync<Resolved>(async () => {
    if (guid) return { group: await CometChat.getGroup(guid) };
    if (uid) return { user: await CometChat.getUser(uid) };
    throw new Error('No conversation target');
  }, [uid, guid, ready]);

  if (!ready || target.loading) {
    return (
      <Screen>
        <Loading label="Opening conversation…" />
      </Screen>
    );
  }
  if (target.error || !target.data) {
    return (
      <Screen>
        <ErrorState
          message={target.error ?? 'This conversation is no longer available.'}
          onRetry={target.reload}
        />
      </Screen>
    );
  }

  const { user, group } = target.data;

  return (
    // Top inset so the message header (peer name + voice/video call buttons) sits
    // BELOW the status bar rather than edge-to-edge under it — otherwise the header
    // is hidden and its call buttons fall in the status-bar touch region (untappable).
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <CometChatMessageHeader
        user={user}
        group={group}
        showBackButton
        onBack={() => navigation.goBack()}
        // Voice + video call buttons on BOTH the 1:1 and group header. Explicit
        // (defaults are already false) to guard against a kit default flip.
        hideVoiceCallButton={false}
        hideVideoCallButton={false}
      />
      <CometChatMessageList
        user={user}
        group={group}
        // No thread panel is wired, so hide the dead "Reply in Thread" action.
        hideReplyInThreadOption
      />
      <CometChatMessageComposer
        user={user}
        group={group}
        keyboardAvoidingViewProps={Platform.OS === 'android' ? {} : { behavior: 'padding' }}
      />
    </SafeAreaView>
  );
}
