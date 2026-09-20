"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash } from "lucide-react";
import { deleteNote } from "@/app/actions/notes";

export function DeleteNoteButton({ id }: { id: string }) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this note?")) {
      setIsDeleting(true);
      const res = await deleteNote(id);
      if (!res.ok) {
        console.error(res.error);
        setIsDeleting(false);
      } else {
        router.push("/notes");
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      className="shrink-0 rounded-lg border border-transparent px-3.5 py-2 text-sm font-medium text-foreground/50 transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
    >
      <span className="inline-flex items-center gap-1.5">
        <Trash size={14} />
        {isDeleting ? "Deleting..." : "Delete"}
      </span>
    </button>
  );
}
