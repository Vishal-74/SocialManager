import { NextResponse } from "next/server";
import crypto from "node:crypto";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getEnvValue } from "@/lib/env/dev-local";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ platform: string }> }
) {
  const { platform } = await params;

  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.redirect(new URL("/login?next=/connect", req.url));

  if (platform === "twitter") {
    const clientId = await getEnvValue("TWITTER_CLIENT_ID");
    const redirectUri =
      (await getEnvValue("TWITTER_REDIRECT_URI")) ??
      new URL("/api/oauth/twitter/callback", req.url).toString();

    if (!clientId) {
      return NextResponse.json(
        {
          ok: false,
          message: "Missing TWITTER_CLIENT_ID (create an X developer app first).",
          platform
        },
        { status: 500 }
      );
    }

    const state = crypto.randomBytes(24).toString("hex");
    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");

    const scopes = ["tweet.read", "tweet.write", "users.read", "offline.access"];
    const authUrl = new URL("https://twitter.com/i/oauth2/authorize");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", scopes.join(" "));
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("code_challenge", codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");

    const res = NextResponse.redirect(authUrl);
    res.cookies.set(`oauth_state_${platform}`, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10
    });
    res.cookies.set(`oauth_verifier_${platform}`, codeVerifier, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10
    });

    return res;
  }

  if (platform === "linkedin") {
    const clientId = await getEnvValue("LINKEDIN_CLIENT_ID");
    const redirectUri =
      (await getEnvValue("LINKEDIN_REDIRECT_URI")) ??
      new URL("/api/oauth/linkedin/callback", req.url).toString();
    const scopesRaw = (await getEnvValue("LINKEDIN_SCOPES")) ?? "";

    if (!clientId) {
      return NextResponse.json(
        {
          ok: false,
          message: "Missing LINKEDIN_CLIENT_ID (create a LinkedIn developer app first).",
          platform
        },
        { status: 500 }
      );
    }

    const state = crypto.randomBytes(24).toString("hex");
    const scopes = scopesRaw
      ? scopesRaw.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean)
      : ["openid", "profile", "email", "w_member_social"];

    const authUrl = new URL("https://www.linkedin.com/oauth/v2/authorization");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", scopes.join(" "));
    authUrl.searchParams.set("state", state);
    // Ensure the user is re-prompted to approve updated scopes (e.g. w_member_social).
    authUrl.searchParams.set("prompt", "consent");

    const res = NextResponse.redirect(authUrl);
    res.cookies.set(`oauth_state_${platform}`, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10
    });

    return res;
  }

  return NextResponse.json(
    {
      ok: false,
      message: "This platform OAuth is not implemented yet.",
      platform
    },
    { status: 501 }
  );
}
