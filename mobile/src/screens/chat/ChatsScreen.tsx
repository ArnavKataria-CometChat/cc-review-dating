/**
 * The Chats inbox (Phase B) — reachable in ONE tap from every role's dashboard.
 *
 * Renders the kit's conversation list. For a member it lists 1:1 threads with
 * their mutual matches; for staff it lists the report-escalation groups they're
 * in. Tapping a row opens the thread (1:1 by UID, group by GUID). The list is
 * populated + gated entirely server-side — this screen never decides who may
 * talk to whom.
 */
import React from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';

import { CometChat } from '@cometchat/chat-sdk-react-native';
import { CometChatConversations } from '@cometchat/chat-uikit-react-native';

import { ErrorState, Loading, Screen } from '../../components/ui';
import { useCometChat } from '../../cometchat/CometChatProvider';
import type { ChatNavigation } from '../../navigation/types';

export function ChatsScreen() {
  const navigation = useNavigation<ChatNavigation>();
  // Staff stacks show a native nav header, so they hide the kit's own header
  // (passed via initialParams); the member tab has no nav header and shows it.
  const hideKitHeader = Boolean((useRoute().params as { hideKitHeader?: boolean } | undefined)?.hideKitHeader);
  const { ready, error } = useCometChat();

  if (error) {
    return (
      <Screen>
        <ErrorState message={`Chat is unavailable: ${error}`} />
      </Screen>
    );
  }
  if (!ready) {
    return (
      <Screen>
        <Loading label="Connecting to chat…" />
      </Screen>
    );
  }

  return (
    <Screen edges={hideKitHeader ? ['bottom'] : ['top', 'bottom']}>
      <CometChatConversations
        hideHeader={hideKitHeader}
        onItemPress={(conversation: CometChat.Conversation) => {
          const type = conversation.getConversationType();
          const entity = conversation.getConversationWith();
          if (type === CometChat.RECEIVER_TYPE.USER) {
            const user = entity as CometChat.User;
            navigation.navigate('Conversation', { uid: user.getUid(), title: user.getName() });
          } else {
            const group = entity as CometChat.Group;
            navigation.navigate('Conversation', { guid: group.getGuid(), title: group.getName() });
          }
        }}
        onError={() => undefined}
      />
    </Screen>
  );
}
