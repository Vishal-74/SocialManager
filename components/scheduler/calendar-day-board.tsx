import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

type ScheduledPostRow = {
  id: string;
  platform: string;
  content: string;
  scheduled_at: string;
  status: string;
};

function dayKeyLocal(iso: string) {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDayLabel(key: string) {
  const d = new Date(`${key}T00:00:00`);
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function minutesSinceMidnight(iso: string) {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function formatTimeFromMinutes(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function CalendarDayBoard({
  posts,
  selectedDay
}: {
  posts: ScheduledPostRow[];
  selectedDay: string | null;
}) {
  const PX_PER_MIN = 1; // makes the day view 1440px tall (1px = 1 minute)
  const CARD_HEIGHT = 110;
  const CARD_GAP = 10;

  const byDay = new Map<string, ScheduledPostRow[]>();
  for (const p of posts) {
    const key = dayKeyLocal(p.scheduled_at);
    const list = byDay.get(key) ?? [];
    list.push(p);
    byDay.set(key, list);
  }

  const days = Array.from(byDay.keys()).sort();
  const effectiveDay = selectedDay && byDay.has(selectedDay) ? selectedDay : days[0] ?? dayKeyLocal(new Date().toISOString());
  const dayPosts = (byDay.get(effectiveDay) ?? [])
    .slice()
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));

  const todayKey = dayKeyLocal(new Date().toISOString());
  const isToday = effectiveDay === todayKey;
  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  const nowTopPx = nowMins * PX_PER_MIN;

  // Cluster close-by events into a single card so we never need horizontal scrolling.
  const clustered: Array<{ topPx: number; items: ScheduledPostRow[] }> = [];
  for (const p of dayPosts) {
    const topPx = minutesSinceMidnight(p.scheduled_at) * PX_PER_MIN;
    const last = clustered[clustered.length - 1];
    if (!last) {
      clustered.push({ topPx, items: [p] });
      continue;
    }
    // If this item would visually overlap the previous cluster card, merge it into that cluster.
    if (topPx < last.topPx + CARD_HEIGHT + CARD_GAP) {
      last.items.push(p);
    } else {
      clustered.push({ topPx, items: [p] });
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <aside className="rounded-lg border bg-muted/20 p-3">
        <div className="text-sm font-medium">Dates</div>
        <p className="mt-1 text-xs text-muted-foreground">Pick a day to preview scheduled activity.</p>
        <Separator className="my-3" />

        {days.length === 0 ? (
          <div className="text-sm text-muted-foreground">No scheduled posts yet.</div>
        ) : (
          <div className="space-y-2">
            {days.map((day) => {
              const count = byDay.get(day)?.length ?? 0;
              const active = day === effectiveDay;
              return (
                <Link
                  key={day}
                  href={`/calendar?day=${encodeURIComponent(day)}`}
                  className={[
                    "flex items-center justify-between rounded-md border px-3 py-2 text-sm",
                    active ? "bg-background" : "bg-background/60 hover:bg-background"
                  ].join(" ")}
                >
                  <span className="truncate">{formatDayLabel(day)}</span>
                  <Badge variant={active ? "secondary" : "outline"} className="tabular-nums">
                    {count}
                  </Badge>
                </Link>
              );
            })}
          </div>
        )}
      </aside>

      <section className="rounded-lg border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
          <div>
            <div className="text-sm font-medium">{formatDayLabel(effectiveDay)}</div>
            <div className="text-xs text-muted-foreground">{dayPosts.length} scheduled</div>
          </div>
          <Badge variant="outline" className="font-mono">
            {effectiveDay}
          </Badge>
        </div>

        {dayPosts.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">No items scheduled for this day.</div>
        ) : (
          <div className="p-4">
            <div className="rounded-lg border bg-background">
              <div className="max-h-[calc(100vh-320px)] overflow-y-auto overflow-x-hidden">
                {/* timeline height: 24 hours */}
                <div className="relative h-[1440px]">
                  {Array.from({ length: 25 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="absolute left-0 right-0 border-t text-xs text-muted-foreground"
                      style={{ top: idx * 60 * PX_PER_MIN }}
                    >
                      <div className="absolute -top-2 left-2 bg-background px-1 font-mono">
                        {String(idx).padStart(2, "0")}:00
                      </div>
                    </div>
                  ))}

                  {/* current time indicator */}
                  {isToday ? (
                    <div
                      className="absolute left-0 right-0"
                      style={{ top: clamp(nowTopPx, 0, 24 * 60 * PX_PER_MIN - 1) }}
                    >
                      <div className="relative">
                        <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-blue-500" />
                        <div className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-medium text-white">
                          Now {formatTimeFromMinutes(nowMins)}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* clusters */}
                  {clustered.map((c, idx) => {
                    const gutterLeft = 64;
                    const cardWidth = "calc(100% - 76px)";
                    const primary = c.items[0]!;
                    const extra = c.items.length - 1;
                    return (
                      <div
                        key={`${primary.id}-${idx}`}
                        className="absolute rounded-lg border bg-muted/30 p-3 shadow-sm"
                        style={{
                          top: c.topPx,
                          left: gutterLeft,
                          width: cardWidth,
                          minHeight: CARD_HEIGHT
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="capitalize">
                              {primary.platform}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{formatTime(primary.scheduled_at)}</span>
                            {extra > 0 ? (
                              <Badge variant="secondary" className="tabular-nums">
                                +{extra}
                              </Badge>
                            ) : null}
                          </div>
                          <Badge variant="secondary" className="capitalize">
                            {primary.status}
                          </Badge>
                        </div>
                        <div className="mt-2 space-y-2">
                          {c.items.slice(0, 4).map((p) => (
                            <div key={p.id} className="rounded-md border bg-background/60 p-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="capitalize">
                                    {p.platform}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">{formatTime(p.scheduled_at)}</span>
                                </div>
                                <span className="text-xs text-muted-foreground capitalize">{p.status}</span>
                              </div>
                              <div className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-muted-foreground">
                                {p.content}
                              </div>
                            </div>
                          ))}
                          {c.items.length > 4 ? (
                            <div className="text-xs text-muted-foreground">And {c.items.length - 4} more…</div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Tip: use the left list to switch days. Drag/drop rescheduling comes later.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
