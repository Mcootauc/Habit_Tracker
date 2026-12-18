"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { listNotes } from "@/lib/data/notes";
import type { Note } from "@/lib/types";

export type ActionResult<T = void> = 
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function createNote({
  title,
  content,
  starred = false,
}: {
  title: string;
  content: string;
  starred?: boolean;
}): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      title: title.trim(),
      content: content.trim(),
      starred,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/notes");
  return { ok: true, data: { id: data.id } };
}

export async function updateNote(
  id: string,
  {
    title,
    content,
    starred,
  }: {
    title: string;
    content: string;
    starred?: boolean;
  }
): Promise<ActionResult> {
  const { supabase, user } = await requireUser();

  const { error } = await supabase
    .from("notes")
    .update({
      title: title.trim(),
      content: content.trim(),
      starred,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/notes");
  revalidatePath(`/notes/${id}`);
  return { ok: true, data: undefined };
}

export async function toggleStar(id: string, isStarred: boolean): Promise<ActionResult> {
  const { supabase, user } = await requireUser();

  const { error } = await supabase
    .from("notes")
    .update({ starred: isStarred })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/notes");
  revalidatePath(`/notes/${id}`);
  return { ok: true, data: undefined };
}

/**
 * Client-callable "load more" for NotesGrid. Server Components should import
 * `listNotes` from `@/lib/data/notes` directly instead.
 */
export async function getNotes(
  options: Parameters<typeof listNotes>[0] = {},
): Promise<Note[]> {
  return listNotes(options);
}

export async function deleteNote(id: string): Promise<ActionResult> {
  const { supabase, user } = await requireUser();

  const { error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/notes");
  return { ok: true, data: undefined };
}
