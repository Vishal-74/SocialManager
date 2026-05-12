"use client";

import { useMemo, useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

function toLocalDateTimeInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SchedulePostDialog({
  open,
  onOpenChange,
  mode = "schedule"
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: "schedule" | "now";
}) {
  const [content, setContent] = useState("");
  const [scheduledAtLocal, setScheduledAtLocal] = useState(() => {
    const d = new Date(Date.now() + 15 * 60 * 1000);
    return toLocalDateTimeInputValue(d);
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setIsSubmitting(true);
    try {
      const res =
        mode === "now"
          ? await fetch("/api/publish/linkedin-now", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ content })
            })
          : await fetch("/api/scheduler/schedule-linkedin", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ content, scheduledAt: new Date(scheduledAtLocal).toISOString() })
            });
      const payload = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !payload.ok) throw new Error(payload.error ?? (mode === "now" ? "Failed to post" : "Failed to schedule"));
      onOpenChange(false);
      window.location.href = mode === "now" ? "/dashboard" : "/calendar";
    } catch (e) {
      setError(e instanceof Error ? e.message : mode === "now" ? "Failed to post" : "Failed to schedule");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>{mode === "now" ? "Post to LinkedIn now" : "Schedule LinkedIn post"}</DialogTitle>
        <DialogDescription>
          {mode === "now"
            ? "Creates an immediate publish job entry. (Publishing worker comes next.)"
            : "Creates a scheduled job entry. (Publishing worker comes next.)"}
        </DialogDescription>
      </DialogHeader>
      <DialogContent className="space-y-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium">Channel</span>
            <Badge variant="outline">LinkedIn</Badge>
          </div>
          <span className="text-xs text-muted-foreground">Text-only prototype</span>
        </div>

        <div className="space-y-2">
          <Label htmlFor="content">Post content</Label>
          <Textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write something…"
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{content.trim().length} chars</span>
            <span>{mode === "now" ? "Posts immediately" : "Queued for publish worker"}</span>
          </div>
        </div>

        {mode === "schedule" ? (
          <div className="space-y-2">
            <Label htmlFor="scheduledAt">Schedule time</Label>
            <Input
              id="scheduledAt"
              type="datetime-local"
              value={scheduledAtLocal}
              onChange={(e) => setScheduledAtLocal(e.target.value)}
            />
          </div>
        ) : null}
      </DialogContent>
      <DialogFooter>
        <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={isSubmitting || !content.trim()}>
          {isSubmitting ? (mode === "now" ? "Posting..." : "Scheduling...") : mode === "now" ? "Post now" : "Schedule"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
