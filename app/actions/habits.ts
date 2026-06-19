"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayPT } from "@/lib/date";

export type ActionResult = { ok: boolean; error?: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return { supabase, user };
}

/** Add a habit. Only valid "today" — created_at = now() makes this inherent. */
export async function addHabit(name: string): Promise<ActionResult> {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "Name is required." };
  if (trimmed.length > 120)
    return { ok: false, error: "Name is too long." };

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("habits")
    .insert({ user_id: user.id, name: trimmed });

  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true };
}

/** Archive (soft-delete) a habit. Allowed only on today, enforced by the UI. */
export async function archiveHabit(habitId: string): Promise<ActionResult> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("habits")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", habitId)
    .eq("user_id", user.id)
    .is("archived_at", null);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true };
}

/**
 * Toggle a habit's completion on a given date.
 * Allowed on any non-future date; future dates are rejected server-side.
 */
export async function toggleCompletion(
  habitId: string,
  dateKey: string,
  makeComplete: boolean,
): Promise<ActionResult> {
  if (!DATE_RE.test(dateKey)) {
    return { ok: false, error: "Invalid date." };
  }
  if (dateKey > todayPT()) {
    return { ok: false, error: "Cannot edit a future date." };
  }

  const { supabase, user } = await requireUser();

  if (makeComplete) {
    const { error } = await supabase
      .from("completions")
      .upsert(
        { user_id: user.id, habit_id: habitId, date: dateKey },
        { onConflict: "habit_id,date", ignoreDuplicates: true },
      );
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase
      .from("completions")
      .delete()
      .eq("habit_id", habitId)
      .eq("date", dateKey)
      .eq("user_id", user.id);
    if (error) return { ok: false, error: error.message };
  }

  revalidatePath("/");
  return { ok: true };
}
