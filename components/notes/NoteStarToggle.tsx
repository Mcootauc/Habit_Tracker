"use client";

import { useTransition, useOptimistic } from "react";
import { Star } from "lucide-react";
import { toggleStar } from "@/app/actions/notes";

export function NoteStarToggle({
  id,
  initialStarred,
}: {
  id: string;
  initialStarred: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [optimisticStarred, setOptimisticStarred] = useOptimistic(
    initialStarred,
    (_, newState: boolean) => newState
  );

  const handleToggle = () => {
    startTransition(async () => {
      const nextState = !optimisticStarred;
      setOptimisticStarred(nextState);
      const res = await toggleStar(id, nextState);
      if (!res.ok) {
        console.error(res.error);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-label={optimisticStarred ? "Unstar" : "Star"}
      aria-pressed={optimisticStarred}
      className="shrink-0 rounded-md p-1 text-foreground/30 transition-colors hover:text-[#3B82F6] disabled:opacity-50"
    >
      <Star size={18} fill={optimisticStarred ? "#3B82F6" : "none"} className={optimisticStarred ? "text-[#3B82F6]" : ""} />
    </button>
  );
}
