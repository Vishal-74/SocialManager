import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  // Best-effort deletes; ignore "table not found" cases.
  const results: Record<string, string> = {};

  const delScheduled = await supabase.from("scheduled_posts").delete().eq("user_id", user.id);
  if (delScheduled.error) results.scheduled_posts = delScheduled.error.message;

  const delSocial = await supabase.from("social_accounts").delete().eq("user_id", user.id);
  if (delSocial.error) results.social_accounts = delSocial.error.message;

  return NextResponse.json({ ok: true, results });
}

