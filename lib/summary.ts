import type { HabitModel, CompletionModel, MoodModel } from "@/lib/types";
import { addDays } from "@/lib/date";
import { DEFAULT_MOOD } from "@/lib/constants";

export type DaySignal = {
  /** PT date key */
  date: string;
  /** 0-100 */
  completionPct: number;
  habitsCompleted: number;
  habitsTotal: number;
  /** 1-10, DEFAULT_MOOD when not logged */
  mood: number;
  /** false => mood is the assumed default, not real data. A future prompt must be able to say "you only rated 2 of 7 days" instead of hallucinating a flat neutral week. */
  moodLogged: boolean;
};

export function buildWeekSignals(
  habits: HabitModel[],
  completions: CompletionModel[],
  moods: MoodModel[],
  weekStartKey: string,
): DaySignal[] {
  const done = new Set(completions.map((c) => c.habitId + "|" + c.date));
  const moodMap = new Map(moods.map((m) => [m.date, m.score]));

  const activeOn = (h: HabitModel, key: string) =>
    h.createdKey <= key && (h.archivedKey === null || h.archivedKey > key);

  const signals: DaySignal[] = [];

  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStartKey, i);
    const active = habits.filter((h) => activeOn(h, date));
    const habitsTotal = active.length;
    const habitsCompleted = active.filter((h) => done.has(h.id + "|" + date)).length;
    const completionPct = habitsTotal === 0 ? 0 : Math.round((habitsCompleted / habitsTotal) * 100);

    const loggedScore = moodMap.get(date);
    const moodLogged = loggedScore !== undefined;
    const mood = loggedScore ?? DEFAULT_MOOD;

    signals.push({
      date,
      completionPct,
      habitsCompleted,
      habitsTotal,
      mood,
      moodLogged,
    });
  }

  return signals;
}
