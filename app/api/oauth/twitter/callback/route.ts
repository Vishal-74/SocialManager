import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { encryptToken } from "@/lib/crypto/tokens";

function assertParam(url: URL, name: string) {
  const value = url.searchParams.get(name);
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const code = assertParam(url, "code");
    const returnedState = assertParam(url, "state");

    const cookieStore = await cookies();
    const expectedState = cookieStore.get("oauth_state_twitter")?.value;
    const codeVerifier = cookieStore.get("oauth_verifier_twitter")?.value;

    if (!expectedState || !codeVerifier) throw new Error("Missing PKCE cookies; retry connect flow.");
    if (returnedState !== expectedState) throw new Error("Invalid OAuth state; retry connect flow.");

    const clientId = process.env.TWITTER_CLIENT_ID;
    const clientSecret = process.env.TWITTER_CLIENT_SECRET;
    const redirectUri = process.env.TWITTER_REDIRECT_URI ?? new URL("/api/oauth/twitter/callback", req.url).toString();

    if (!clientId) throw new Error("Missing TWITTER_CLIENT_ID");
    if (!clientSecret) throw new Error("Missing TWITTER_CLIENT_SECRET");

    // Exchange code → tokens (Twitter OAuth 2.0 token endpoint)
    const tokenRes = await fetch("https://api.twitter.com/2/oauth2/token", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier
      })
    });

    const tokenJson = (await tokenRes.json().catch(() => null)) as any;
    if (!tokenRes.ok) {
      throw new Error(tokenJson?.error_description ?? tokenJson?.error ?? "Token exchange failed");
    }

    const accessToken = String(tokenJson.access_token ?? "");
    const refreshToken = tokenJson.refresh_token ? String(tokenJson.refresh_token) : null;
    const expiresIn = tokenJson.expires_in ? Number(tokenJson.expires_in) : null;

    if (!accessToken) throw new Error("No access token returned by Twitter");

    const supabase = createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.redirect(new URL("/login?next=/connect", req.url));

    // Fetch Twitter user profile
    const meRes = await fetch("https://api.twitter.com/2/users/me?user.fields=profile_image_url,username", {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    const meJson = (await meRes.json().catch(() => null)) as any;
    if (!meRes.ok) throw new Error(meJson?.title ?? "Failed to fetch Twitter profile");

    const platformUserId = String(meJson?.data?.id ?? "");
    const username = String(meJson?.data?.username ?? "");
    const profileImage = meJson?.data?.profile_image_url ? String(meJson.data.profile_image_url) : null;
    if (!platformUserId || !username) throw new Error("Twitter profile response missing id/username");

    const service = createSupabaseServiceClient();
    const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : null;

    const { error } = await service.from("social_accounts").upsert(
      {
        user_id: user.id,
        platform: "twitter",
        access_token: encryptToken(accessToken),
        refresh_token: refreshToken ? encryptToken(refreshToken) : null,
        platform_user_id: platformUserId,
        username,
        profile_image: profileImage,
        expires_at: expiresAt
      },
      { onConflict: "user_id,platform" }
    );

    if (error) throw new Error(error.message);

    const res = NextResponse.redirect(new URL("/connect", req.url));
    res.cookies.delete("oauth_state_twitter");
    res.cookies.delete("oauth_verifier_twitter");
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "OAuth callback failed";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

