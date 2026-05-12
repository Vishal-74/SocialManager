"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function DangerZone() {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reset() {
    setIsLoading(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/debug/cleanup", { method: "POST" });
      const payload = (await res.json()) as { ok: boolean; error?: string; results?: Record<string, string> };
      if (!res.ok || !payload.ok) throw new Error(payload.error ?? "Reset failed");
      const hasErr = payload.results && Object.keys(payload.results).length > 0;
      setMessage(hasErr ? `Reset done (some warnings).` : "Reset done.");
      window.location.href = "/dashboard";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reset failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium">Danger zone</div>
      <p className="text-sm text-muted-foreground">
        Clears dashboard data for the current user (connected accounts + scheduled posts).
      </p>

      {message ? (
        <Alert>
          <AlertTitle>Done</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Button variant="secondary" onClick={reset} disabled={isLoading}>
        {isLoading ? "Resetting..." : "Reset dashboard data"}
      </Button>
    </div>
  );
}

