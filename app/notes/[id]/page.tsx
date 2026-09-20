import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { MarkdownBody } from "@/components/notes/MarkdownBody";
import { NoteStarToggle } from "@/components/notes/NoteStarToggle";
import { DeleteNoteButton } from "@/components/notes/DeleteNoteButton";
import { getNoteById } from "@/app/actions/notes";

function formatDate(isoOrDateStr: string) {
  const isDateOnly = isoOrDateStr.length === 10 && isoOrDateStr.includes("-");
  const dateObj = new Date(isDateOnly ? isoOrDateStr + "T00:00:00" : isoOrDateStr);
  return new Intl.DateTimeFormat("en-US", {
    month: "numeric",
    day: "numeric",
    year: "2-digit",
  }).format(dateObj);
}

export default async function ViewNotePage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const noteId = params.id;

  const note = await getNoteById(noteId);

  if (!note) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/notes"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-foreground/45 transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Back to Notes
        </Link>

        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-semibold text-foreground">{note.title}</h1>
              <NoteStarToggle id={note.id} initialStarred={note.starred} />
            </div>
            <p className="mt-1 text-sm text-foreground/40">{formatDate(note.created_at)}</p>
          </div>

          <div className="flex items-center gap-2">
            <DeleteNoteButton id={note.id} />
            <Link
              href={`/notes/${note.id}/edit`}
              className="shrink-0 rounded-lg border border-white/10 px-3.5 py-2 text-sm font-medium text-foreground/70 transition-colors hover:border-white/20 hover:text-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                <Pencil size={14} />
                Edit
              </span>
            </Link>
          </div>
        </div>

        <MarkdownBody content={note.content} />
      </div>
    </div>
  );
}
