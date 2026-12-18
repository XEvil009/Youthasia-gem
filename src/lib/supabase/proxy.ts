import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { applySecurityHeaders } from '@/lib/security/security-headers';
import { getSupabasePublicConfig } from '@/lib/supabase/env';

export async function updateSession(request: NextRequest) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    const fallbackResponse = NextResponse.next({ request });
    applySecurityHeaders(fallbackResponse.headers);
    return fallbackResponse;
  }

  const { url, publishableKey } = getSupabasePublicConfig();

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        supabaseResponse = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });

        Object.entries(headers ?? {}).forEach(([name, value]) => {
          supabaseResponse.headers.set(name, value);
        });
      },
    },
  });

  // Verify the JWT and refresh the session when required.
  await supabase.auth.getClaims();

  applySecurityHeaders(supabaseResponse.headers);
  return supabaseResponse;
}
