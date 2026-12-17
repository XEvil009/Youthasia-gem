import { NextResponse } from "next/server";
import { MFA_PROOF_COOKIE_NAME } from "@/lib/auth/session-auth";
import { isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  if (isSupabaseAuthConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Proceed cleanly even if upstream session was already invalidated
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(MFA_PROOF_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
