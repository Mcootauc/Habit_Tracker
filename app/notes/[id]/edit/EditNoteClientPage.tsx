"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PostEditor } from "@/components/notes/PostEditor";
import { updateNote } from "@/app/actions/notes";
import type { Note } from "@/lib/types";

export default function EditNoteClientPage({ note }: { note: Note }) {
  const router = useRouter();

  const handleSave = async (data: { title: string; content: string; starred: boolean }) => {
    const res = await updateNote(note.id, data);
    if (!res.ok) throw new Error(res.error);
    router.push(`/notes/${note.id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6">
        <Link
          href={`/notes/${note.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-foreground/45 transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Back to Notes
        </Link>
      </div>

      <PostEditor
        mode="edit"
        initialTitle={note.title}
        initialContent={note.content}
        initialStarred={note.starred}
        backHref={`/notes/${note.id}`}
        onSave={handleSave}
      />
    </div>
  );
}
