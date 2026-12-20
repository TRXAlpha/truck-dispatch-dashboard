import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Shared Supabase browser client for the dispatcher prototype.
 * When env vars are missing or still placeholders, the app stays on mock/localStorage.
 */
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const anonKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  ''
).trim();

const COMPANY_CODE_KEY = 'truck_dispatch_company_code';

let companyCode = '';

/** Security code sent on every database request so one company cannot read another. */
export function setCompanyCode(code: string) {
  companyCode = code.trim().toUpperCase();
  if (companyCode) localStorage.setItem(COMPANY_CODE_KEY, companyCode);
  else localStorage.removeItem(COMPANY_CODE_KEY);
}

export function getCompanyCode(): string {
  if (companyCode) return companyCode;
  return (localStorage.getItem(COMPANY_CODE_KEY) || '').trim().toUpperCase();
}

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
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          const code = getCompanyCode();
          if (code) headers.set('x-company-code', code);
          return fetch(input, { ...init, headers });
        },
      },
    })
  : null;
