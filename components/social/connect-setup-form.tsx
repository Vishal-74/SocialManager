"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function redirectFor(platform: string) {
  if (platform === "linkedin") return "http://localhost:4007/integrations/social/linkedin";
  if (platform === "twitter") return "http://localhost:4007/api/oauth/twitter/callback";
  return "";
}

export function ConnectSetupForm({ platform }: { platform: string }) {
  const router = useRouter();
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [redirectUri, setRedirectUri] = useState(() => redirectFor(platform));
  const [scopes, setScopes] = useState(() =>
    platform === "linkedin" ? "openid profile email w_member_social" : ""
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const redirectUrl = useMemo(() => redirectUri || redirectFor(platform), [platform, redirectUri]);

  async function save() {
    setError(null);
    setOk(null);
    setIsSaving(true);
    try {
      if (platform === "linkedin") {
        const res = await fetch("/api/settings/integrations/linkedin", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ clientId, clientSecret, redirectUri, scopes })
        });
        const payload = (await res.json()) as { ok: boolean; error?: string; message?: string };
        if (!res.ok || !payload.ok) throw new Error(payload.error ?? "Failed to save");
        setOk("Saved. Redirecting to LinkedIn…");
        setClientSecret("");
        router.push(`/api/oauth/${platform}/start`);
        return;
      }

      if (platform === "twitter") {
        const res = await fetch("/api/settings/integrations/twitter", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ clientId, clientSecret })
        });
        const payload = (await res.json()) as { ok: boolean; error?: string; message?: string };
        if (!res.ok || !payload.ok) throw new Error(payload.error ?? "Failed to save");
        setOk("Saved. Redirecting to Twitter/X…");
        setClientSecret("");
        router.push(`/api/oauth/${platform}/start`);
        return;
      }

      throw new Error("Setup UI not implemented for this platform yet.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {ok ? (
        <Alert>
          <AlertTitle>Saved</AlertTitle>
          <AlertDescription>{ok}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {redirectUrl ? (
        <Alert>
          <AlertTitle>Redirect URL</AlertTitle>
          <AlertDescription>
            This must exactly match what you registered in the provider app: <span className="font-mono">{redirectUrl}</span>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4">
        {platform === "linkedin" ? (
          <div className="space-y-2">
            <Label htmlFor="redirect_uri">Redirect URI (must match LinkedIn app)</Label>
            <Input
              id="redirect_uri"
              value={redirectUri}
              onChange={(e) => setRedirectUri(e.target.value)}
              autoComplete="off"
              placeholder="http://localhost:3000/api/oauth/linkedin/callback"
            />
          </div>
        ) : null}
        {platform === "linkedin" ? (
          <div className="space-y-2">
            <Label htmlFor="li_scopes">Scopes (space or comma separated)</Label>
            <Input
              id="li_scopes"
              value={scopes}
              onChange={(e) => setScopes(e.target.value)}
              autoComplete="off"
              placeholder="openid profile email w_member_social"
            />
            <p className="text-xs text-muted-foreground">
              For posting, you must include <span className="font-mono text-foreground">w_member_social</span>.
            </p>
          </div>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="client_id">Client ID</Label>
          <Input id="client_id" value={clientId} onChange={(e) => setClientId(e.target.value)} autoComplete="off" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client_secret">Client Secret</Label>
          <Input
            id="client_secret"
            type="password"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" asChild>
          <Link href="/connect">Back</Link>
        </Button>
        <div className="flex items-center gap-2">
          <Button onClick={save} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save"}
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/api/oauth/${platform}/start`}>Continue</Link>
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Local dev only: never enter client secrets in a browser UI in production.
      </p>
    </div>
  );
}
