import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SOCIAL_PLATFORMS } from "@/lib/social/platforms";
import { SchedulePostButton } from "@/components/scheduler/schedule-post-button";
import { Separator } from "@/components/ui/separator";
import { PlatformPill } from "@/components/social/platform-pill";

export default async function DashboardPage() {
  const supabase = createSupabaseServerClient();
  // This page is also protected by middleware; SSR check keeps it honest for direct renders.
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/dashboard");

  const { data: connected } = await supabase
    .from("social_accounts")
    .select("platform,username")
    .eq("user_id", user.id);

  const byPlatform = new Map((connected ?? []).map((row) => [row.platform, row]));

  const { data: upcoming, error: upcomingError } = await supabase
    .from("scheduled_posts")
    .select("id,platform,content,scheduled_at,status")
    .eq("user_id", user.id)
    .order("scheduled_at", { ascending: true })
    .limit(5);

  const scheduledCount = upcomingError ? 0 : (upcoming ?? []).length;
  const connectedCount = (connected ?? []).length;

  return (
    <main className="container py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Signed in as {user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <SchedulePostButton mode="now" />
            <SchedulePostButton mode="schedule" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Connected channels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{connectedCount}</div>
              <p className="mt-1 text-xs text-muted-foreground">Accounts connected to publish.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Upcoming scheduled</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{scheduledCount}</div>
              <p className="mt-1 text-xs text-muted-foreground">Next 5 scheduled items.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm">
                <span className="font-medium">Prototype:</span>{" "}
                <span className="text-muted-foreground">LinkedIn connect + schedule (publish worker next)</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Upcoming</CardTitle>
              <CardDescription>What’s scheduled next.</CardDescription>
            </CardHeader>
            <CardContent>
              {!upcoming || upcoming.length === 0 ? (
                <div className="rounded-lg border bg-muted/30 p-6 text-sm text-muted-foreground">
                  No scheduled posts yet. Use “Schedule post” to add one.
                </div>
              ) : (
                <div className="space-y-3">
                  {upcoming.map((p: any) => (
                    <div key={p.id} className="rounded-lg border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-medium capitalize">{p.platform}</div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(p.scheduled_at).toLocaleString()}
                        </div>
                      </div>
                      <Separator className="my-3" />
                      <div className="line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">{p.content}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Channels</CardTitle>
              <CardDescription>Connection status per platform.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {SOCIAL_PLATFORMS.map((p) => {
                const row = byPlatform.get(p.id);
                return (
                  <PlatformPill key={p.id} platform={p} connected={!!row} subtitle={row?.username ?? null} />
                );
              })}
              <p className="pt-2 text-xs text-muted-foreground">
                Scheduling currently supports LinkedIn only.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
