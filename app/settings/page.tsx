import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IntegrationSettingsForm } from "@/components/settings/integration-settings-form";
import { Separator } from "@/components/ui/separator";
import { DangerZone } from "@/components/settings/danger-zone";

export default async function SettingsPage() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/settings");

  return (
    <main className="container py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
            <CardDescription>
              Local dev helper: set integration keys via UI. This writes to <span className="font-medium text-foreground">.env.local</span> on the server.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <IntegrationSettingsForm />
            <Separator className="my-6" />
            <DangerZone />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
