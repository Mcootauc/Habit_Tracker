"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayPT } from "@/lib/date";
import type { ActionResult } from "@/app/actions/habits";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return { supabase, user };
}

export async function setMood(dateKey: string, score: number): Promise<ActionResult> {
  if (!DATE_RE.test(dateKey)) {
    return { ok: false, error: "Invalid date." };
  }
  if (dateKey > todayPT()) {
    return { ok: false, error: "Cannot edit a future date." };
  }
  if (!Number.isInteger(score) || score < 1 || score > 10) {
    return { ok: false, error: "Score must be an integer between 1 and 10." };
  }

  const { supabase, user } = await requireUser();

  const { error } = await supabase
    .from("moods")
    .upsert(
      { user_id: user.id, date: dateKey, score, updated_at: new Date().toISOString() },
      { onConflict: "user_id,date" },
    );

  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  return { ok: true };
}

export async function clearMood(dateKey: string): Promise<ActionResult> {
  if (!DATE_RE.test(dateKey)) {
    return { ok: false, error: "Invalid date." };
  }
  if (dateKey > todayPT()) {
    return { ok: false, error: "Cannot edit a future date." };
  }

  const { supabase, user } = await requireUser();

  const { error } = await supabase
    .from("moods")
    .delete()
    .eq("date", dateKey)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  return { ok: true };
}
