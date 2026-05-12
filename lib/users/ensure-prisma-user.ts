import type { User as SupabaseUser } from "@supabase/supabase-js";

import { prisma } from "@/lib/db/prisma";

export async function ensurePrismaUser(user: SupabaseUser) {
  if (!process.env.DATABASE_URL) return;

  // Prisma uses the same UUID value as Supabase auth.users.id
  await prisma.user.upsert({
    where: { id: user.id },
    create: { id: user.id, email: user.email ?? "" },
    update: { email: user.email ?? "" }
  });
}

