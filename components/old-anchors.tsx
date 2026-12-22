"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Sections that used to be on the home page, and where each one is now.
const MOVED: Record<string, string> = {
  "#features": "/features/#features",
  "#next": "/features/#next",
  "#looks": "/docs/technical/#looks",
  "#keyboard": "/docs/technical/#shortcuts",
};

/** Keeps links such as /#next working on the static export, where the server never sees the hash. */
export function OldAnchors() {
  const router = useRouter();
  useEffect(() => {
    const to = MOVED[window.location.hash];
    if (to) router.replace(to);
  }, [router]);
  return null;
}
