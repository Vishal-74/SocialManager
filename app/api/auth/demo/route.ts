import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";

import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { createRouteHandlerSupabaseClient } from "@/lib/supabase/route-handler";
import { ensurePrismaUser } from "@/lib/users/ensure-prisma-user";

export async function POST(req: NextRequest) {
  const service = createSupabaseServiceClient();

  const random = crypto.randomBytes(8).toString("hex");
  const email = `demo+${random}@example.com`;
  const password = `DemoPass_${crypto.randomBytes(10).toString("base64url")}`;

  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  });

  if (error || !data.user) {
    return NextResponse.json({ ok: false, error: error?.message ?? "Failed to create demo user" }, { status: 500 });
  }

  await ensurePrismaUser(data.user as any);

  const { supabase, applyCookies } = createRouteHandlerSupabaseClient(req);
  const signIn = await supabase.auth.signInWithPassword({ email, password });
  if (signIn.error) {
    return applyCookies(
      NextResponse.json({ ok: false, error: signIn.error.message }, { status: 500 })
    );
  }

  return applyCookies(
    NextResponse.json({
      ok: true
    })
  );
}

