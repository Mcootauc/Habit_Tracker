"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PostEditor } from "@/components/notes/PostEditor";
import { createNote } from "@/app/actions/notes";

export default function CreateNotePage() {
  const router = useRouter();

  const handleSave = async (data: { title: string; content: string; starred: boolean }) => {
    const res = await createNote(data);
    if (!res.ok) throw new Error(res.error);
    router.push(`/notes/${res.data.id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6">
        <Link
          href="/notes"
          className="inline-flex items-center gap-1.5 text-sm text-foreground/45 transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Back to Notes
        </Link>
      </div>

      <PostEditor mode="create" backHref="/notes" onSave={handleSave} />
    </div>
  );
}
