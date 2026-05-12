import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ platform: string }> }
) {
  const { platform } = await params;

  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login?next=/connect", _req.url));
  }

  await supabase.from("social_accounts").delete().eq("user_id", user.id).eq("platform", platform);
  return NextResponse.redirect(new URL("/connect", _req.url));
}
