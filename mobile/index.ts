// MUST be the first import — RNGH patches the global gesture system before any
// screen renders. The CometChat composer / bottom-sheet gestures depend on it.
import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
