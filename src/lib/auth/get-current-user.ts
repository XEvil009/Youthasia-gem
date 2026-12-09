import 'server-only';

import type { User } from '@supabase/supabase-js';

import { createClient } from '@/lib/supabase/server';

/**
 * Resolves the current Supabase identity on the server.
 *
 * getSession() is used only as a cheap absence check. Its returned user data is
 * never treated as authoritative. getUser() verifies the identity with the
 * Supabase Auth service before the user is returned.
 *
 * A missing session returns null. An Auth verification failure throws so an
 * upstream Auth outage is not silently misrepresented as an anonymous user.
 */
export async function getCurrentUser(): Promise<User | null> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return null;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error('Unable to verify the current Supabase identity.');
  }

  return user;
}
