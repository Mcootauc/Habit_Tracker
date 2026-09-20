"use client";

import { useState } from "react";
import { NoteCard } from "@/components/notes/NoteCard";
import type { Note } from "@/lib/types";
import { toggleStar, getNotes, deleteNote } from "@/app/actions/notes";

export function NotesGrid({
  initialStarred,
  initialRecent,
}: {
  initialStarred: Note[];
  initialRecent: Note[];
}) {
  const [starred, setStarred] = useState(initialStarred);
  const [recent, setRecent] = useState(initialRecent);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(initialRecent.length === 10);

  const handleToggleStar = async (id: string, isStarred: boolean) => {
    // Optimistic UI handled within NoteCard per-item visually, 
    // but we let server revalidation resync the arrays. 
    // We still just call the server action here.
    const res = await toggleStar(id, isStarred);
    if (!res.ok) {
      console.error(res.error);
    }
  };

  const handleDeleteNote = async (id: string) => {
    // Optimistically remove from arrays
    setStarred((prev) => prev.filter((n) => n.id !== id));
    setRecent((prev) => prev.filter((n) => n.id !== id));
    
    const res = await deleteNote(id);
    if (!res.ok) {
      console.error(res.error);
    }
  };

  const loadMore = async () => {
    if (!recent.length) return;
    setIsLoadingMore(true);
    try {
      const cursor = recent[recent.length - 1].created_at;
      const nextBatch = await getNotes({ starredOnly: false, limit: 10, cursor });
      setRecent((prev) => [...prev, ...nextBatch]);
      setHasMore(nextBatch.length === 10);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <>
      {starred.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-medium text-foreground/50">⭐ Starred</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {starred.map((note) => (
              <NoteCard key={note.id} note={note} onToggleStar={handleToggleStar} onDelete={handleDeleteNote} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-medium text-foreground/50">Recent</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {recent.map((note) => (
            <NoteCard key={note.id} note={note} onToggleStar={handleToggleStar} onDelete={handleDeleteNote} />
          ))}
        </div>

        {hasMore && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-foreground/60 transition-colors hover:border-white/20 hover:text-foreground disabled:opacity-50"
            >
              {isLoadingMore ? "Loading..." : "Load more"}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
