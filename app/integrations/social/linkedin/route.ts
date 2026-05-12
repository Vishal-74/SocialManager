import { handleLinkedInCallback } from "@/lib/oauth/linkedin-callback";

export async function GET(req: Request) {
  return handleLinkedInCallback(req);
}

