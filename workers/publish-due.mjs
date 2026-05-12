import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TOKEN_ENCRYPTION_KEY = process.env.TOKEN_ENCRYPTION_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
}
if (!TOKEN_ENCRYPTION_KEY) {
  throw new Error("Missing TOKEN_ENCRYPTION_KEY");
}

// AES-256-GCM decrypt for our token payload (same format as lib/crypto/tokens.ts)
function loadKey() {
  const raw = TOKEN_ENCRYPTION_KEY;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, "hex");
  try {
    const b64 = Buffer.from(raw, "base64");
    if (b64.length === 32) return b64;
  } catch {}
  const buf = Buffer.from(raw, "utf8");
  if (buf.length === 32) return buf;
  throw new Error("TOKEN_ENCRYPTION_KEY must be 32 bytes (or 64 hex chars, or base64 for 32 bytes)");
}

async function publishLinkedIn({ encryptedAccessToken, personId, text }) {
  const key = loadKey();
  const json = Buffer.from(encryptedAccessToken, "base64").toString("utf8");
  const payload = JSON.parse(json);
  const iv = Buffer.from(payload.iv, "base64");
  const tag = Buffer.from(payload.tag, "base64");
  const data = Buffer.from(payload.data, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const accessToken = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");

  const pinned = process.env.LINKEDIN_VERSION || null;
  const candidates = [];
  if (pinned) {
    candidates.push(pinned);
  } else {
    const d = new Date();
    d.setDate(1);
    for (let i = 0; i < 12; i++) {
      candidates.push(`${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`);
      d.setMonth(d.getMonth() - 1);
    }
  }

  let lastBody = "";
  let res = null;
  for (const ver of candidates) {
    res = await fetch("https://api.linkedin.com/rest/posts", {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
        "Linkedin-Version": ver
      },
      body: JSON.stringify({
        author: `urn:li:person:${personId}`,
        commentary: text,
        visibility: "PUBLIC",
        distribution: {
          feedDistribution: "MAIN_FEED",
          targetEntities: [],
          thirdPartyDistributionChannels: []
        },
        lifecycleState: "PUBLISHED",
        isReshareDisabledByAuthor: false
      })
    });

    if (res.status !== 426) break;
    lastBody = await res.clone().text().catch(() => "");
    if (!lastBody.includes("NONEXISTENT_VERSION")) break;
  }

  const body = await res.text();
  if (!res.ok) throw new Error(body || lastBody || `LinkedIn post failed (${res.status})`);
  const postId = res.headers.get("x-restli-id") || null;
  return { postId };
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
});

async function tick() {
  const nowIso = new Date().toISOString();

  const { data: due, error } = await supabase
    .from("scheduled_posts")
    .select("id,user_id,platform,content,scheduled_at,status")
    .eq("status", "scheduled")
    .lte("scheduled_at", nowIso)
    .order("scheduled_at", { ascending: true })
    .limit(20);

  if (error) {
    console.error("[worker] fetch due error:", error.message);
    return;
  }
  if (!due || due.length === 0) return;

  for (const job of due) {
    // claim job
    const { data: claimed, error: claimErr } = await supabase
      .from("scheduled_posts")
      .update({ status: "publishing" })
      .eq("id", job.id)
      .eq("status", "scheduled")
      .select("id")
      .maybeSingle();

    if (claimErr) {
      console.error("[worker] claim error:", claimErr.message);
      continue;
    }
    if (!claimed) continue;

    try {
      if (job.platform !== "linkedin") throw new Error(`Unsupported platform: ${job.platform}`);

      const { data: account, error: accErr } = await supabase
        .from("social_accounts")
        .select("access_token,platform_user_id")
        .eq("user_id", job.user_id)
        .eq("platform", "linkedin")
        .maybeSingle();
      if (accErr) throw new Error(accErr.message);
      if (!account) throw new Error("LinkedIn not connected for this user.");

      const { postId } = await publishLinkedIn({
        encryptedAccessToken: account.access_token,
        personId: account.platform_user_id,
        text: job.content
      });

      await supabase
        .from("scheduled_posts")
        .update({
          status: "published",
          published_at: new Date().toISOString(),
          platform_post_id: postId,
          error: null
        })
        .eq("id", job.id);
      console.log("[worker] published", job.id, postId ? `(${postId})` : "");
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      await supabase
        .from("scheduled_posts")
        .update({
          status: "failed",
          error: message
        })
        .eq("id", job.id);
      console.error("[worker] failed", job.id, message);
    }
  }
}

console.log("[worker] publish-due starting. polling every 15s");
setInterval(tick, 15_000);
tick();
