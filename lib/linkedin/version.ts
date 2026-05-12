function ym(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}${m}`;
}

export function getLinkedInVersionCandidates(): string[] {
  const pinned = process.env.LINKEDIN_VERSION;
  if (pinned) return [pinned];

  const out: string[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = 0; i < 12; i++) {
    out.push(ym(d));
    d.setMonth(d.getMonth() - 1);
  }
  return out;
}

export async function linkedinFetchWithVersionFallback(
  url: string,
  init: RequestInit & { headers?: Record<string, string> }
) {
  const candidates = getLinkedInVersionCandidates();
  let lastBody = "";

  for (const version of candidates) {
    const headers: Record<string, string> = {
      ...(init.headers ?? {}),
      "Linkedin-Version": version
    };

    const res = await fetch(url, { ...init, headers });
    if (res.status !== 426) return res;

    lastBody = await res.clone().text().catch(() => "");
    if (!lastBody.includes("NONEXISTENT_VERSION")) return res;
  }

  return new Response(lastBody || "LinkedIn version fallback exhausted", { status: 426 });
}
