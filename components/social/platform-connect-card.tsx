import Link from "next/link";

import type { SocialPlatform } from "@/lib/social/platforms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export function PlatformConnectCard({
  platform,
  isConnected
}: {
  platform: SocialPlatform;
  isConnected: boolean;
}) {
  const Icon = platform.Icon;

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="grid size-9 place-items-center rounded-lg border bg-muted text-foreground">
              <Icon className="size-5" />
            </div>
            <CardTitle className="text-base">{platform.name}</CardTitle>
          </div>
          {isConnected ? (
            <Badge className="bg-emerald-600 text-white hover:bg-emerald-600" variant="secondary">
              Connected
            </Badge>
          ) : (
            <Badge variant="outline" className="text-muted-foreground">
              Not connected
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">{platform.description}</CardContent>
      <CardFooter className="justify-end gap-2">
        {isConnected ? (
          <Button variant="secondary" asChild>
            <Link href={`/api/oauth/${platform.id}/disconnect`}>Disconnect</Link>
          </Button>
        ) : (
          <Button asChild>
            <Link
              href={
                platform.id === "linkedin" || platform.id === "twitter"
                  ? `/connect/setup?platform=${platform.id}`
                  : `/api/oauth/${platform.id}/start`
              }
            >
              Connect
            </Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
