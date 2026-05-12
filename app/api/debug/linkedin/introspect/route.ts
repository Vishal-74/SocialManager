import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { decryptToken } from "@/lib/crypto/tokens";
import { getEnvValue } from "@/lib/env/dev-local";

export async function GET(req: Request) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { data: account, error: accountError } = await supabase
    .from("social_accounts")
    .select("access_token")
    .eq("user_id", user.id)
    .eq("platform", "linkedin")
    .maybeSingle();

  if (accountError) return NextResponse.json({ ok: false, error: accountError.message }, { status: 400 });
  if (!account) return NextResponse.json({ ok: false, error: "LinkedIn is not connected." }, { status: 400 });

  const clientId = await getEnvValue("LINKEDIN_CLIENT_ID");
  const clientSecret = await getEnvValue("LINKEDIN_CLIENT_SECRET");
  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { ok: false, error: "Missing LINKEDIN_CLIENT_ID/LINKEDIN_CLIENT_SECRET (set them in Connect setup)." },
      { status: 400 }
    );
  }

  const token = decryptToken(account.access_token);

  const res = await fetch("https://www.linkedin.com/oauth/v2/introspectToken", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      token
    })
  });

  const body = await res.text();
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: body || `Introspect failed (${res.status})` }, { status: 400 });
  }

  return NextResponse.json({ ok: true, introspection: JSON.parse(body) });
}

