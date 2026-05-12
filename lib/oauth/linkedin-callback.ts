import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { encryptToken } from "@/lib/crypto/tokens";
import { getEnvValue } from "@/lib/env/dev-local";
import { linkedinFetchWithVersionFallback } from "@/lib/linkedin/version";

function assertParam(url: URL, name: string) {
  const value = url.searchParams.get(name);
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

export async function handleLinkedInCallback(req: Request) {
  try {
    const url = new URL(req.url);
    const oauthError = url.searchParams.get("error");
    const oauthErrorDescription = url.searchParams.get("error_description");
    if (oauthError) {
      throw new Error(oauthErrorDescription ? `${oauthError}: ${oauthErrorDescription}` : oauthError);
    }

    const code = assertParam(url, "code");
    const returnedState = assertParam(url, "state");

    const cookieStore = await cookies();
    const expectedState = cookieStore.get("oauth_state_linkedin")?.value;
    if (!expectedState) throw new Error("Missing OAuth state cookie; retry connect flow.");
    if (returnedState !== expectedState) throw new Error("Invalid OAuth state; retry connect flow.");

    const clientId = await getEnvValue("LINKEDIN_CLIENT_ID");
    const clientSecret = await getEnvValue("LINKEDIN_CLIENT_SECRET");
    const redirectUri = (await getEnvValue("LINKEDIN_REDIRECT_URI")) ?? "";

    if (!clientId) throw new Error("Missing LINKEDIN_CLIENT_ID");
    if (!clientSecret) throw new Error("Missing LINKEDIN_CLIENT_SECRET");
    if (!redirectUri) throw new Error("Missing LINKEDIN_REDIRECT_URI");

    const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        client_secret: clientSecret
      })
    });

    const tokenJson = (await tokenRes.json().catch(() => null)) as any;
    if (!tokenRes.ok) {
      throw new Error(tokenJson?.error_description ?? tokenJson?.error ?? "Token exchange failed");
    }

    const accessToken = String(tokenJson.access_token ?? "");
    const expiresIn = tokenJson.expires_in ? Number(tokenJson.expires_in) : null;
    if (!accessToken) throw new Error("No access token returned by LinkedIn");

    const supabase = createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.redirect(new URL("/login?next=/connect", req.url));

    // Prefer /rest/me for a member id we can use as urn:li:person:{id} in Posts API.
    let platformUserId = "";
    let username = "";
    let profileImage: string | null = null;

    const restMeRes = await linkedinFetchWithVersionFallback("https://api.linkedin.com/rest/me", {
      headers: {
        authorization: `Bearer ${accessToken}`,
        "X-Restli-Protocol-Version": "2.0.0"
      }
    });
    const restMeJson = (await restMeRes.json().catch(() => null)) as any;
    if (restMeRes.ok && restMeJson?.id) {
      platformUserId = String(restMeJson.id);
      const first = restMeJson?.localizedFirstName ? String(restMeJson.localizedFirstName) : "";
      const last = restMeJson?.localizedLastName ? String(restMeJson.localizedLastName) : "";
      username = `${first} ${last}`.trim() || platformUserId;
    } else {
      // Fallback: OIDC userinfo (gives "sub", may not be the member id)
      const meRes = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { authorization: `Bearer ${accessToken}` }
      });
      const meJson = (await meRes.json().catch(() => null)) as any;
      if (!meRes.ok) {
        throw new Error(
          restMeJson?.message ??
            meJson?.error_description ??
            meJson?.error ??
            "Failed to fetch LinkedIn identity"
        );
      }
      platformUserId = String(meJson?.sub ?? "");
      username = String(meJson?.name ?? meJson?.preferred_username ?? platformUserId);
      profileImage = meJson?.picture ? String(meJson.picture) : null;
    }

    if (!platformUserId) throw new Error("LinkedIn identity response missing id");

    const service = createSupabaseServiceClient();
    const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : null;

    const { error } = await service.from("social_accounts").upsert(
      {
        user_id: user.id,
        platform: "linkedin",
        access_token: encryptToken(accessToken),
        refresh_token: null,
        platform_user_id: platformUserId,
        username,
        profile_image: profileImage,
        expires_at: expiresAt
      },
      { onConflict: "user_id,platform" }
    );
    if (error) throw new Error(error.message);

    const res = NextResponse.redirect(new URL("/connect", req.url));
    res.cookies.delete("oauth_state_linkedin");
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "OAuth callback failed";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
