import Link from "next/link";
import { Plus } from "lucide-react";
import { NotesGrid } from "@/components/notes/NotesGrid";
import { getNotes } from "@/app/actions/notes";

export const metadata = {
  title: "Notes - Momentum",
};

export default async function NotesHomePage() {
  const [starred, recent] = await Promise.all([
    getNotes({ starredOnly: true, limit: 1000 }), // no limit for starred per requirements (passed undefined/large number)
    getNotes({ starredOnly: false, limit: 10 }),
  ]);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-foreground">Notes</h1>
          <Link
            href="/notes/create"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4f8ff8]"
          >
            <Plus size={16} />
            Create Post
          </Link>
        </div>

        <NotesGrid initialStarred={starred} initialRecent={recent} />
      </div>
    </div>
  );
}
