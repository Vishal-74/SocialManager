import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { createRouteHandlerSupabaseClient } from "@/lib/supabase/route-handler";
import { ensurePrismaUser } from "@/lib/users/ensure-prisma-user";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  next: z.string().optional()
});

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid input" }, { status: 400 });
  }

  const { supabase, applyCookies } = createRouteHandlerSupabaseClient(req);

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password
  });

  if (error) {
    return applyCookies(NextResponse.json({ ok: false, error: error.message }, { status: 400 }));
  }

  // If email confirmations are enabled, user may not have a session yet.
  if (data.user) await ensurePrismaUser(data.user);

  const needsEmailConfirmation = !data.session;

  return applyCookies(
    NextResponse.json({
      ok: true,
      needsEmailConfirmation
    })
  );
}
