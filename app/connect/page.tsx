import { PlatformConnectCard } from "@/components/social/platform-connect-card";
import { SOCIAL_PLATFORMS } from "@/lib/social/platforms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ConnectPage() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  // Middleware should prevent this, but keep server-render honest.
  if (!user) {
    return (
      <main className="container py-10">
        <div className="mx-auto max-w-4xl space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Connect Accounts</CardTitle>
              <CardDescription>Please sign in first.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>
    );
  }

  const { data: connected } = await supabase
    .from("social_accounts")
    .select("platform")
    .eq("user_id", user.id);

  const connectedSet = new Set((connected ?? []).map((row) => row.platform));

  return (
    <main className="container py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Connect</h1>
          <p className="text-sm text-muted-foreground">Attach channels to publish and schedule posts.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Channels</CardTitle>
            <CardDescription>
              Tip: LinkedIn OIDC connect works now; posting requires LinkedIn “Share on LinkedIn” product approval.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SOCIAL_PLATFORMS.map((platform) => (
                <PlatformConnectCard key={platform.id} platform={platform} isConnected={connectedSet.has(platform.id)} />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
