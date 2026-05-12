import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="container py-10">
      <div className="mx-auto max-w-3xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Social Manager</CardTitle>
            <CardDescription>
              Connect accounts, write posts, schedule publishing, and track analytics — built minimal-first.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row">
            <Button asChild>
              <Link href="/dashboard">Go to dashboard</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/connect">Connect accounts</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

