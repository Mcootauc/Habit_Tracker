"use client";

import { useTransition, useOptimistic, useState } from "react";
import Link from "next/link";
import { Star, Trash } from "lucide-react";
import type { Note } from "@/lib/types";

function formatDate(isoOrDateStr: string) {
  const isDateOnly = isoOrDateStr.length === 10 && isoOrDateStr.includes("-");
  const dateObj = new Date(isDateOnly ? isoOrDateStr + "T00:00:00" : isoOrDateStr);
  return new Intl.DateTimeFormat("en-US", {
    month: "numeric",
    day: "numeric",
    year: "2-digit",
  }).format(dateObj);
}

interface NoteCardProps {
  note: Note;
  onToggleStar?: (id: string, isStarred: boolean) => Promise<any>;
  onDelete?: (id: string) => Promise<any>;
}

export function NoteCard({ note, onToggleStar, onDelete }: NoteCardProps) {
  const [isPending, startTransition] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);
  const [optimisticStarred, setOptimisticStarred] = useOptimistic(
    note.starred,
    (_, newState: boolean) => newState
  );

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleStar) {
      startTransition(async () => {
        const nextState = !optimisticStarred;
        setOptimisticStarred(nextState);
        await onToggleStar(note.id, nextState);
      });
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete && window.confirm("Are you sure you want to delete this note?")) {
      setIsDeleting(true);
      await onDelete(note.id);
      setIsDeleting(false);
    }
  };

  return (
    <Link
      href={`/notes/${note.id}`}
      className="group relative flex flex-col gap-2 rounded-lg border border-white/10 bg-white/[0.02] p-4 transition-colors hover:border-white/20"
    >
      {onDelete && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending || isDeleting}
          aria-label="Delete note"
          className="absolute bottom-4 right-3 rounded-md p-1 text-foreground/30 opacity-0 transition-all hover:text-red-500 group-hover:opacity-100 disabled:opacity-50"
        >
          <Trash size={16} strokeWidth={2} />
        </button>
      )}

      <button
        type="button"
        onClick={handleToggle}
        disabled={isPending || isDeleting}
        aria-label={optimisticStarred ? "Unstar note" : "Star note"}
        aria-pressed={optimisticStarred}
        className="absolute right-3 top-3 rounded-md p-1 text-foreground/30 transition-colors hover:text-[#3B82F6] disabled:opacity-50"
      >
        <Star
          size={16}
          strokeWidth={2}
          fill={optimisticStarred ? "#3B82F6" : "none"}
          className={optimisticStarred ? "text-[#3B82F6]" : ""}
        />
      </button>

      <h3 className="truncate pr-7 text-[15px] font-medium leading-tight text-foreground">
        {note.title}
      </h3>
      <p className="text-xs text-foreground/40">{formatDate(note.created_at)}</p>
      <p className="line-clamp-2 text-sm leading-relaxed text-foreground/55">
        {note.content.slice(0, 80)}
        {note.content.length > 80 ? "…" : ""}
      </p>
    </Link>
  );
}
