"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function AuthForm({
  mode,
  nextPath
}: {
  mode: "login" | "signup";
  nextPath?: string;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData(e.currentTarget);
      const email = String(formData.get("email") ?? "");
      const password = String(formData.get("password") ?? "");

      const res = await fetch(mode === "login" ? "/api/auth/sign-in" : "/api/auth/sign-up", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({ email, password, next: nextPath })
      });

      const contentType = res.headers.get("content-type") ?? "";
      const payload: any =
        contentType.includes("application/json")
          ? ((await res.json()) as { ok: boolean; error?: string })
          : ({ ok: false, error: await res.text() } as { ok: boolean; error?: string });
      if (!res.ok || !payload.ok) throw new Error(payload.error ?? "Auth failed");

      if (mode === "signup" && payload.needsEmailConfirmation) {
        setInfo("Check your email to confirm your account, then come back and sign in.");
        return;
      }

      // middleware redirects protected pages; force refresh for SSR auth state
      window.location.href = nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Auth failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function useDemo() {
    setError(null);
    setInfo(null);
    setIsDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const contentType = res.headers.get("content-type") ?? "";
      const payload =
        contentType.includes("application/json")
          ? ((await res.json()) as { ok: boolean; error?: string })
          : ({ ok: false, error: await res.text() } as { ok: boolean; error?: string });
      if (!res.ok || !payload.ok) throw new Error(payload.error ?? "Failed to create demo user");
      window.location.href = nextPath && nextPath.startsWith("/") ? nextPath : "/connect";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create demo user");
    } finally {
      setIsDemoLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {info ? (
        <Alert>
          <AlertTitle>Next step</AlertTitle>
          <AlertDescription>{info}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Auth error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" placeholder="you@company.com" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>

      <Button className="w-full" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Working..." : mode === "login" ? "Sign in" : "Create account"}
      </Button>

      {mode === "login" ? (
        <Button className="w-full" type="button" variant="secondary" onClick={useDemo} disabled={isDemoLoading}>
          {isDemoLoading ? "Creating demo..." : "Use demo account"}
        </Button>
      ) : null}

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            <span>Don&apos;t have an account?</span>
            <Link className="text-foreground underline underline-offset-4" href={nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup"}>
              Sign up
            </Link>
          </>
        ) : (
          <>
            <span>Already have an account?</span>
            <Link className="text-foreground underline underline-offset-4" href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}>
              Sign in
            </Link>
          </>
        )}
      </div>
    </form>
  );
}
