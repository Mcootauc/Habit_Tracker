"use client";

import { useRouter, usePathname } from "next/navigation";
import { SectionToggle } from "./SectionToggle";

/**
 * Sticky top bar shared by every /notes page: just the Habits/Notes
 * segmented toggle. Each page renders its own row underneath (title +
 * action, back link + heading, etc).
 */
export function NotesTopBar() {
  const router = useRouter();
  const pathname = usePathname();
  const section = pathname?.startsWith("/notes") ? "notes" : "habits";

  return (
    <div className="sticky top-0 z-20 border-b border-white/10 bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center px-4 py-3 sm:px-6">
        <SectionToggle
          value={section}
          onChange={(next) => router.push(next === "habits" ? "/" : "/notes")}
        />
      </div>
    </div>
  );
}
