import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  content: z.string().min(1).max(3000),
  scheduledAt: z.string().datetime()
});

export async function POST(req: Request) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });

  const { data: accounts } = await supabase
    .from("social_accounts")
    .select("platform")
    .eq("user_id", user.id)
    .eq("platform", "linkedin")
    .limit(1);

  if (!accounts || accounts.length === 0) {
    return NextResponse.json({ ok: false, error: "LinkedIn is not connected." }, { status: 400 });
  }

  const { error } = await supabase.from("scheduled_posts").insert({
    user_id: user.id,
    platform: "linkedin",
    content: parsed.data.content,
    scheduled_at: parsed.data.scheduledAt,
    status: "scheduled"
  });

  if (error) {
    const msg = error.message ?? "Failed to schedule";
    if (msg.includes("Could not find the table") || msg.includes("schema cache")) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Missing table scheduled_posts in Supabase. Run supabase/sql/001_scheduled_posts.sql in Supabase SQL Editor, then retry."
        },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
