import { NextResponse, type NextRequest } from "next/server";

import { createRouteHandlerSupabaseClient } from "@/lib/supabase/route-handler";

export async function POST(req: NextRequest) {
  const { supabase, applyCookies } = createRouteHandlerSupabaseClient(req);
  await supabase.auth.signOut();
  return applyCookies(NextResponse.json({ ok: true }));
}
