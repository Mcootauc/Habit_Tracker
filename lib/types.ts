// Shapes passed from the server page to the Momentum client component.

export type HabitModel = {
  id: string;
  name: string;
  /** PT calendar date key (YYYY-MM-DD) the habit was created. */
  createdKey: string;
  /** PT date key the habit was archived, or null if still active. */
  archivedKey: string | null;
};

export type CompletionModel = {
  habitId: string;
  /** PT calendar date key (YYYY-MM-DD). */
  date: string;
};

export type MoodModel = {
  /** PT calendar date key (YYYY-MM-DD). */
  date: string;
  /** Integer 1-10. */
  score: number;
};

export type Note = {
  id: string;
  short_id: number;
  title: string;
  content: string;
  starred: boolean;
  created_at: string;
  updated_at: string;
};
