import { decryptToken } from "@/lib/crypto/tokens";
import { linkedinFetchWithVersionFallback } from "@/lib/linkedin/version";

export async function publishLinkedInTextPost({
  encryptedAccessToken,
  personId,
  text
}: {
  encryptedAccessToken: string;
  personId: string;
  text: string;
}) {
  const accessToken = decryptToken(encryptedAccessToken);

  // Best-effort: try /rest/me to get a member id (some apps get 403 without extra permissions),
  // otherwise fall back to the stored id from connect flow.
  let authorPersonId = personId;
  try {
    const meRes = await linkedinFetchWithVersionFallback("https://api.linkedin.com/rest/me", {
      headers: {
        authorization: `Bearer ${accessToken}`,
        "X-Restli-Protocol-Version": "2.0.0"
      }
    });
    if (meRes.ok) {
      const meJson = (await meRes.json().catch(() => null)) as any;
      const resolvedPersonId = String(meJson?.id ?? "");
      if (resolvedPersonId) authorPersonId = resolvedPersonId;
    }
  } catch {
    // ignore
  }
  if (!authorPersonId) throw new Error("Could not resolve LinkedIn member id");

  const res = await linkedinFetchWithVersionFallback("https://api.linkedin.com/rest/posts", {
    method: "POST",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0"
    },
    body: JSON.stringify({
      author: `urn:li:person:${authorPersonId}`,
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

  const body = await res.text();
  if (!res.ok) {
    // Surface LinkedIn JSON errors nicely when possible.
    try {
      const parsed = JSON.parse(body) as any;
      if (parsed?.message) throw new Error(parsed.message);
    } catch {
      // ignore
    }
    throw new Error(body || `LinkedIn post failed (${res.status})`);
  }

  const postId = res.headers.get("x-restli-id") ?? "";
  return { postId, raw: body };
}
