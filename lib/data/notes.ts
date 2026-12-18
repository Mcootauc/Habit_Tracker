import "server-only";

import { requireUser } from "@/lib/supabase/server";
import type { Note } from "@/lib/types";

/**
 * Server-only note reads for Server Components. Kept out of the "use server"
 * actions file so they aren't exposed as public Server Action endpoints.
 */

export async function listNotes({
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
    .eq("starred", starredOnly)
    .order("created_at", { ascending: false });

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
