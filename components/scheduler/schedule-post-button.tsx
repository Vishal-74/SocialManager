"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { SchedulePostDialog } from "@/components/scheduler/schedule-post-dialog";

export function SchedulePostButton({
  mode = "schedule"
}: {
  mode?: "schedule" | "now";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} variant={mode === "now" ? "secondary" : "default"}>
        {mode === "now" ? "Post now" : "Schedule post"}
      </Button>
      <SchedulePostDialog open={open} onOpenChange={setOpen} mode={mode} />
    </>
  );
}
