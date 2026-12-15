import { NextResponse } from "next/server";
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

  return NextResponse.json({ ok: true });
}
