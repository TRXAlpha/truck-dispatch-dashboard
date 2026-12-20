import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Shared Supabase browser client for the dispatcher prototype.
 * When env vars are missing or still placeholders, the app stays on mock/localStorage.
 */
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
// New Supabase projects call it the publishable key; older ones the anon key.
const anonKey = (
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
)?.trim() ?? '';

const looksConfigured =
  Boolean(url) &&
  Boolean(anonKey) &&
  !url.includes('your_supabase') &&
  anonKey !== 'your_supabase_anon_key' &&
  anonKey !== 'your_supabase_publishable_key' &&
  anonKey !== 'REPLACE_WITH_LOCAL_ANON_KEY';

export const isSupabaseConfigured = (): boolean => looksConfigured;

export const supabase: SupabaseClient | null = looksConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;
