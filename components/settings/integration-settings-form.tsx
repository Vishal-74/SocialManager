"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function IntegrationSettingsForm() {
  const [linkedinClientId, setLinkedinClientId] = useState("");
  const [linkedinClientSecret, setLinkedinClientSecret] = useState("");
  const [linkedinRedirectUri, setLinkedinRedirectUri] = useState("http://localhost:4007/integrations/social/linkedin");
  const [linkedinScopes, setLinkedinScopes] = useState("openid profile email w_member_social");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function saveLinkedIn() {
    setError(null);
    setOk(null);
    setIsSaving(true);
    try {
      const res = await fetch("/api/settings/integrations/linkedin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          clientId: linkedinClientId,
          clientSecret: linkedinClientSecret,
          redirectUri: linkedinRedirectUri,
          scopes: linkedinScopes
        })
      });
      const payload = (await res.json()) as { ok: boolean; error?: string; message?: string };
      if (!res.ok || !payload.ok) throw new Error(payload.error ?? "Failed to save");
      setOk(payload.message ?? "Saved.");
      setLinkedinClientSecret("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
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

      <div className="space-y-2">
        <div className="text-sm font-medium">LinkedIn</div>
        <p className="text-sm text-muted-foreground">Redirect URL must match your LinkedIn app exactly.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="li_redirect_uri">Redirect URI</Label>
          <Input
            id="li_redirect_uri"
            value={linkedinRedirectUri}
            onChange={(e) => setLinkedinRedirectUri(e.target.value)}
            placeholder="http://localhost:3000/api/oauth/linkedin/callback"
            autoComplete="off"
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="li_scopes">Scopes</Label>
          <Input
            id="li_scopes"
            value={linkedinScopes}
            onChange={(e) => setLinkedinScopes(e.target.value)}
            placeholder="openid profile email w_member_social"
            autoComplete="off"
          />
          <p className="text-xs text-muted-foreground">
            Posting requires <span className="font-mono text-foreground">w_member_social</span>.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="li_client_id">Client ID</Label>
          <Input
            id="li_client_id"
            value={linkedinClientId}
            onChange={(e) => setLinkedinClientId(e.target.value)}
            placeholder="..."
            autoComplete="off"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="li_client_secret">Client Secret</Label>
          <Input
            id="li_client_secret"
            value={linkedinClientSecret}
            onChange={(e) => setLinkedinClientSecret(e.target.value)}
            placeholder="..."
            type="password"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex items-center justify-end">
        <Button type="button" onClick={saveLinkedIn} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save LinkedIn keys"}
        </Button>
      </div>

      <Alert>
        <AlertTitle>Security note</AlertTitle>
        <AlertDescription>
          This is a local-dev convenience. In production you should never enter client secrets in a browser UI; use platform
          environment variables / secret manager instead.
        </AlertDescription>
      </Alert>
    </div>
  );
}
