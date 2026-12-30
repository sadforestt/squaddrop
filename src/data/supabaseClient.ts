import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// Expo ersetzt diese Zugriffe beim Bauen, sie müssen darum genau so ausgeschrieben sein.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function connect(): SupabaseClient | null {
  if (!url || !publishableKey) return null;
  const client = createClient(url, publishableKey, {
    auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  if (Platform.OS !== 'web') {
    // Im Hintergrund pausieren Timer, darum die Token-Erneuerung an den App-Status hängen.
    AppState.addEventListener('change', (status) => {
      if (status === 'active') void client.auth.startAutoRefresh();
      else void client.auth.stopAutoRefresh();
    });
  }
  return client;
}

/** `null`, solange keine Zugangsdaten in `.env.local` stehen. */
export const supabase = connect();
