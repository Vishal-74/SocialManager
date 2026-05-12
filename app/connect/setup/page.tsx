import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConnectSetupForm } from "@/components/social/connect-setup-form";

export default async function ConnectSetupPage({
  searchParams
}: {
  searchParams: Promise<{ platform?: string }>;
}) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/connect");

  const { platform } = await searchParams;
  if (!platform) redirect("/connect");

  return (
    <main className="container py-10">
      <div className="mx-auto max-w-lg space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Connect setup</CardTitle>
            <CardDescription>
              Enter your developer app credentials for <span className="font-medium text-foreground">{platform}</span>.
              This is a local-dev convenience.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConnectSetupForm platform={platform} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

