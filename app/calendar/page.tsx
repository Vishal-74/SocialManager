import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SchedulePostButton } from "@/components/scheduler/schedule-post-button";
import { CalendarDayBoard } from "@/components/scheduler/calendar-day-board";

export default async function CalendarPage({
  searchParams
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/calendar");

  const { data: posts } = await supabase
    .from("scheduled_posts")
    .select("id,platform,content,scheduled_at,status")
    .eq("user_id", user.id)
    .order("scheduled_at", { ascending: true });

  const { day } = await searchParams;

  return (
    <main className="container py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
            <p className="text-sm text-muted-foreground">Day view: activity by time for a selected date.</p>
          </div>
          <div className="flex items-center gap-2">
            <SchedulePostButton mode="now" />
            <SchedulePostButton mode="schedule" />
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Day View</CardTitle>
            <CardDescription>Select a date to see scheduled activity by time.</CardDescription>
          </CardHeader>
          <CardContent>
            <CalendarDayBoard posts={(posts ?? []) as any} selectedDay={day ?? null} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
