"use server";

import { revalidatePath } from "next/cache";
import { createClient, requireUser } from "@/lib/supabase/server";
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

export async function getNotes({
  starredOnly = false,
  limit = 10,
  cursor,
}: {
  starredOnly?: boolean;
  limit?: number;
  cursor?: string; // ISO date string
} = {}): Promise<Note[]> {
  const { supabase, user } = await requireUser();

  let query = supabase
    .from("notes")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (starredOnly) {
    query = query.eq("starred", true);
  } else {
    query = query.eq("starred", false);
  }

  if (limit) {
    query = query.limit(limit);
  }

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data, error } = await query;
  
  if (error) throw new Error(error.message);
  return data as Note[];
}

export async function getNoteById(id: string): Promise<Note | null> {
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Note | null;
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
