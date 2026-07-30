import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  CometChatThemeProvider,
  CometChatI18nProvider,
} from '@cometchat/chat-uikit-react-native';

import { AuthProvider } from './src/auth/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';

/**
 * Root wrapper chain. The CometChat UI Kit requires (outermost → in):
 * GestureHandlerRootView → SafeAreaProvider → CometChatThemeProvider →
 * CometChatI18nProvider. The per-user CometChat init/login provider lives deeper,
 * inside RootNavigator, because it needs the app session (see CometChatProvider).
 */
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <CometChatThemeProvider>
          <CometChatI18nProvider>
            <AuthProvider>
              <StatusBar style="dark" />
              <RootNavigator />
            </AuthProvider>
          </CometChatI18nProvider>
        </CometChatThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
