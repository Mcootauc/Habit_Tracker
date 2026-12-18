import { redirect } from "next/navigation";
import { getAuth } from "@/lib/supabase/server";
import { todayPT, toPTDateKey } from "@/lib/date";
import { ACCENT, GLOW, PULSE_ON_COMPLETE } from "@/lib/constants";
import type { HabitModel, CompletionModel, MoodModel } from "@/lib/types";
import Momentum from "@/components/Momentum";

export default async function Home() {
  // Defense in depth behind proxy.ts; verified locally, so it's nearly free.
  const { supabase, user } = await getAuth();

  if (!user) {
    redirect("/login");
  }

  const [{ data: habitRows }, { data: completionRows }, { data: moodRows }] = await Promise.all([
    supabase
      .from("habits")
      .select("id, name, created_at, archived_at")
      .order("created_at", { ascending: true }),
    supabase.from("completions").select("habit_id, date"),
    supabase.from("moods").select("date, score"),
  ]);

  const habits: HabitModel[] = (habitRows ?? []).map((h) => ({
    id: h.id,
    name: h.name,
    createdKey: toPTDateKey(h.created_at),
    archivedKey: h.archived_at ? toPTDateKey(h.archived_at) : null,
  }));

  const completions: CompletionModel[] = (completionRows ?? []).map((c) => ({
    habitId: c.habit_id,
    // `date` comes back as a YYYY-MM-DD string from Postgres `date` columns.
    date: c.date as string,
  }));

  const moods: MoodModel[] = (moodRows ?? []).map((m) => ({
    date: m.date as string,
    score: m.score as number,
  }));

  return (
    <Momentum
      habits={habits}
      completions={completions}
      moods={moods}
      todayKey={todayPT()}
      accent={ACCENT}
      glow={GLOW}
      pulseOnComplete={PULSE_ON_COMPLETE}
    />
  );
}
