import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { Button } from "@/components/ui/button";
import { ShellNav } from "@/components/shell/shell-nav";
import { AuthedNav } from "@/components/shell/authed-nav";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-semibold tracking-tight">
              Social Manager
            </Link>
            <span className="hidden text-xs text-muted-foreground sm:inline">Minimal automation</span>
          </div>
          {user ? <AuthedNav /> : <ShellNav isAuthed={false} />}
        </div>
      </header>
      {children}
    </div>
  );
}
