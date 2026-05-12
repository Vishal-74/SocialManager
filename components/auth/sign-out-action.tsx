"use client";

import { useState } from "react";

export function useSignOutAction() {
  const [isLoading, setIsLoading] = useState(false);

  async function signOut() {
    setIsLoading(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
      window.location.href = "/";
    } finally {
      setIsLoading(false);
    }
  }

  return { signOut, isLoading };
}

