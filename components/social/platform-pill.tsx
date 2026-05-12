import type { SocialPlatform } from "@/lib/social/platforms";
import { Badge } from "@/components/ui/badge";

export function PlatformPill({
  platform,
  connected,
  subtitle
}: {
  platform: SocialPlatform;
  connected: boolean;
  subtitle?: string | null;
}) {
  const Icon = platform.Icon;
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
      <div className="flex items-center gap-3">
        <div className="grid size-9 place-items-center rounded-lg border bg-muted">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{platform.name}</div>
          {subtitle ? <div className="truncate text-xs text-muted-foreground">{subtitle}</div> : null}
        </div>
      </div>
      {connected ? (
        <Badge className="bg-emerald-600 text-white hover:bg-emerald-600" variant="secondary">
          Connected
        </Badge>
      ) : (
        <Badge variant="outline" className="text-muted-foreground">
          Not connected
        </Badge>
      )}
    </div>
  );
}

