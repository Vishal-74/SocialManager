import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { publishLinkedInTextPost } from "@/lib/publishers/linkedin";

const schema = z.object({
  content: z.string().min(1).max(3000)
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

  const { data: account, error: accountError } = await supabase
    .from("social_accounts")
    .select("access_token,platform_user_id")
    .eq("user_id", user.id)
    .eq("platform", "linkedin")
    .maybeSingle();

  if (accountError) return NextResponse.json({ ok: false, error: accountError.message }, { status: 400 });
  if (!account) return NextResponse.json({ ok: false, error: "LinkedIn is not connected." }, { status: 400 });

  // Create a record for tracking even for "post now"
  const scheduledAt = new Date().toISOString();
  const { data: row, error: insertError } = await supabase
    .from("scheduled_posts")
    .insert({
      user_id: user.id,
      platform: "linkedin",
      content: parsed.data.content,
      scheduled_at: scheduledAt,
      status: "publishing"
    })
    .select("id")
    .maybeSingle();

  if (insertError) return NextResponse.json({ ok: false, error: insertError.message }, { status: 400 });

  try {
    const { postId } = await publishLinkedInTextPost({
      encryptedAccessToken: account.access_token,
      personId: account.platform_user_id,
      text: parsed.data.content
    });

    await supabase
      .from("scheduled_posts")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        platform_post_id: postId ?? null,
        error: null
      })
      .eq("id", row?.id ?? "");

    return NextResponse.json({ ok: true, postId: postId ?? null });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Publish failed";
    if (row?.id) {
      await supabase
        .from("scheduled_posts")
        .update({
          status: "failed",
          error: message
        })
        .eq("id", row.id);
    }
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

