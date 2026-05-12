import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";

import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  clientId: z.string().min(5),
  clientSecret: z.string().min(5)
});

function upsertEnvLine(existing: string, key: string, value: string) {
  const line = `${key}=${JSON.stringify(value)}`;
  const regex = new RegExp(`^${key}=.*$`, "m");
  if (regex.test(existing)) return existing.replace(regex, line);
  const trimmed = existing.trimEnd();
  return `${trimmed}\n${line}\n`;
}

export async function POST(req: NextRequest) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });

  const envPath = path.join(process.cwd(), ".env.local");
  let current = "";
  try {
    current = await fs.readFile(envPath, "utf8");
  } catch {
    current = "";
  }

  current = upsertEnvLine(current, "TWITTER_CLIENT_ID", parsed.data.clientId);
  current = upsertEnvLine(current, "TWITTER_CLIENT_SECRET", parsed.data.clientSecret);
  current = upsertEnvLine(current, "TWITTER_REDIRECT_URI", "http://localhost:4007/api/oauth/twitter/callback");

  await fs.writeFile(envPath, current, "utf8");

  return NextResponse.json({
    ok: true,
    message: "Saved to .env.local."
  });
}
