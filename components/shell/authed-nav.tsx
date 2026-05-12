"use client";

import { ShellNav } from "@/components/shell/shell-nav";
import { useSignOutAction } from "@/components/auth/sign-out-action";

export function AuthedNav() {
  const { signOut } = useSignOutAction();
  return <ShellNav isAuthed={true} onSignOut={signOut} />;
}

