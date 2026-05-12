import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

type ScheduledPostRow = {
  id: string;
  platform: string;
  content: string;
  scheduled_at: string;
  status: string;
};

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString();
}

export function CalendarList({ posts }: { posts: ScheduledPostRow[] }) {
  if (!posts.length) {
    return (
      <div className="rounded-lg border bg-muted/30 p-6 text-sm text-muted-foreground">
        No scheduled posts yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {posts.map((post) => (
        <div key={post.id} className="rounded-lg border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="capitalize">
                {post.platform}
              </Badge>
              <span className="text-sm text-muted-foreground">{formatDateTime(post.scheduled_at)}</span>
            </div>
            <Badge variant="secondary" className="capitalize">
              {post.status}
            </Badge>
          </div>
          <Separator className="my-3" />
          <div className="whitespace-pre-wrap text-sm text-muted-foreground">{post.content}</div>
        </div>
      ))}
    </div>
  );
}
