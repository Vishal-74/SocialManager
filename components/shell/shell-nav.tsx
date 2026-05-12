"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/compose", label: "Compose" },
  { href: "/calendar", label: "Calendar" },
  { href: "/connect", label: "Connect" },
  { href: "/settings", label: "Settings" }
];

export function ShellNav({
  isAuthed,
  onSignOut
}: {
  isAuthed: boolean;
  onSignOut?: () => void;
}) {
  const pathname = usePathname();

  if (!isAuthed) {
    return (
      <nav className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link href="/signup">Sign up</Link>
        </Button>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-1">
      {LINKS.map((l) => {
        const active = pathname === l.href || pathname?.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "rounded-md px-3 py-2 text-sm transition-colors",
              active ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {l.label}
          </Link>
        );
      })}
      <Button variant="ghost" size="sm" onClick={onSignOut} className="ml-1">
        Sign out
      </Button>
    </nav>
  );
}
