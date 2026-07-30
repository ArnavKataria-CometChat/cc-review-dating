/**
 * Runtime configuration.
 *
 * The backend base URL is resolved (in priority order) from:
 *   1. `EXPO_PUBLIC_API_URL`  — env var, honoured automatically by Expo at build time.
 *   2. `expo.extra.apiUrl`    — value in app.json (overridable per build profile).
 *   3. A platform-aware localhost default (Android emulator cannot see the host's
 *      `localhost`, it must use the `10.0.2.2` alias).
 *
 * No secrets live here — only a base URL. See README for the full REST contract.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

function platformDefault(): string {
  // Android emulator maps the host loopback to 10.0.2.2; iOS sim shares localhost.
  return Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';
}

const fromEnv = process.env.EXPO_PUBLIC_API_URL;
const fromExtra = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl;

export const API_URL: string = (fromEnv || fromExtra || platformDefault()).replace(/\/$/, '');

export const APP_NAME = 'Sparkmatch';
