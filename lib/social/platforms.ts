import {
  Facebook,
  Instagram,
  Linkedin,
  MessageCircle,
  Twitter
} from "lucide-react";
import type React from "react";

export type SocialPlatformId = "twitter" | "linkedin" | "instagram" | "facebook" | "threads";

export type SocialPlatform = {
  id: SocialPlatformId;
  name: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
};

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  {
    id: "twitter",
    name: "Twitter / X",
    description: "OAuth 2.0 PKCE",
    Icon: Twitter
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    description: "r_liteprofile + w_member_social",
    Icon: Linkedin
  },
  {
    id: "instagram",
    name: "Instagram",
    description: "Facebook Graph API OAuth",
    Icon: Instagram
  },
  {
    id: "facebook",
    name: "Facebook Pages",
    description: "pages_manage_posts",
    Icon: Facebook
  },
  {
    id: "threads",
    name: "Threads",
    description: "Meta OAuth (threads_basic + publish)",
    Icon: MessageCircle
  }
];
