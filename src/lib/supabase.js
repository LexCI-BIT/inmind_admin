import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Fail loudly at boot rather than with an opaque 401 on the first query.
if (!url || !anonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.'
  );
}

// Distinct storageKey from inmind-app's client. Both apps point at the same
// Supabase project, so if they are ever served from the same origin the
// default key would let one app's session overwrite the other's.
export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'inmind_admin_auth',
  },
});

export const SUPABASE_URL = url;

// Roles allowed to use this console at all. Everything else is bounced.
export const ADMIN_ROLES = ['admin', 'superadmin'];
