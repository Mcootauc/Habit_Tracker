"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  addDays,
  addMonth,
  dayNum,
  dowName,
  fmtNow,
  monName,
  monthFirstKey,
  weekStartOf,
  MONTH_NAMES,
} from "@/lib/date";
import { addHabit, archiveHabit, toggleCompletion } from "@/app/actions/habits";
import { setMood, clearMood } from "@/app/actions/mood";
import type { HabitModel, CompletionModel, MoodModel } from "@/lib/types";
import { MOOD_COLORS, MOOD_LABELS, DEFAULT_MOOD } from "@/lib/constants";

type Props = {
  habits: HabitModel[];
  completions: CompletionModel[];
  moods: MoodModel[];
  todayKey: string;
  accent: string;
  glow: string;
  pulseOnComplete: boolean;
};

// ---- pure visual helpers (ported from the design) ----
function hexA(hex: string, a: number): string {
  const n = hex.replace("#", "");
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

type Inten = { bg: string; border: string; glow: string };
function intensity(pct: number, accent: string, glow: string): Inten {
  const L = pct === 0 ? 0 : pct < 34 ? 1 : pct < 67 ? 2 : pct < 100 ? 3 : 4;
  if (L === 0)
    return {
      bg: "rgba(255,255,255,0.022)",
      border: "1px solid rgba(59,130,246,0.08)",
      glow: "none",
    };
  if (L === 1)
    return {
      bg: hexA(accent, 0.2),
      border: "1px solid " + hexA(accent, 0.18),
      glow: "none",
    };
  if (L === 2)
    return {
      bg: hexA(accent, 0.4),
      border: "1px solid " + hexA(accent, 0.3),
      glow: "none",
    };
  if (L === 3)
    return {
      bg: hexA(accent, 0.64),
      border: "1px solid " + hexA(glow, 0.3),
      glow: "0 0 6px " + hexA(glow, 0.25),
    };
  return {
    bg: "linear-gradient(135deg, " + accent + ", " + glow + ")",
    border: "1px solid " + hexA(glow, 0.5),
    glow: "0 0 9px " + hexA(glow, 0.55),
  };
}

const ck = (habitId: string, dateKey: string) => habitId + "|" + dateKey;

export default function Momentum({
  habits: habitsProp,
  completions: completionsProp,
  moods: moodsProp,
  todayKey,
  accent,
  glow,
  pulseOnComplete,
}: Props) {
  // Local mirrors of server data for instant (optimistic) UI. They reset from
  // props whenever the server re-renders after a mutation (revalidatePath),
  // which also naturally reverts a failed optimistic change.
  const [habits, setHabits] = useState<HabitModel[]>(habitsProp);
  const [done, setDone] = useState<Set<string>>(
    () => new Set(completionsProp.map((c) => ck(c.habitId, c.date))),
  );
  const [moodMap, setMoodMap] = useState<Map<string, number>>(
    () => new Map(moodsProp.map((m) => [m.date, m.score]))
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHabits(habitsProp);
  }, [habitsProp]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDone(new Set(completionsProp.map((c) => ck(c.habitId, c.date))));
  }, [completionsProp]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMoodMap(new Map(moodsProp.map((m) => [m.date, m.score])));
  }, [moodsProp]);

  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [weekStartKey, setWeekStartKey] = useState(() => weekStartOf(todayKey));
  const [monthAnchor, setMonthAnchor] = useState(() => monthFirstKey(todayKey));
  const [calOpen, setCalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [nowStr, setNowStr] = useState("");
  const [pulsedId, setPulsedId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNowStr(fmtNow());
    const t = setInterval(() => setNowStr(fmtNow()), 1000);
    return () => {
      clearInterval(t);
      if (pulseTimer.current) clearTimeout(pulseTimer.current);
    };
  }, []);

  // ---- domain logic (active-on-date rules) ----
  const activeOn = (h: HabitModel, key: string) =>
    h.createdKey <= key && (h.archivedKey === null || h.archivedKey > key);

  const pctFor = useMemo(() => {
    return (key: string): number => {
      const active = habits.filter((h) => activeOn(h, key));
      if (active.length === 0) return 0;
      const c = active.filter((h) => done.has(ck(h.id, key))).length;
      return Math.round((c / active.length) * 100);
    };
  }, [habits, done]);

  const streak = useMemo(() => {
    if (!habits.length) return 0;
    let k = todayKey;
    let n = 0;
    let guard = 0;
    if (pctFor(k) < 100) k = addDays(k, -1);
    while (pctFor(k) === 100 && guard < 400) {
      n++;
      k = addDays(k, -1);
      guard++;
    }
    return n;
  }, [habits, pctFor, todayKey]);

  // ---- navigation handlers ----
  const isFuture = (key: string) => key > todayKey;
  const select = (key: string) => {
    if (isFuture(key)) return;
    setSelectedKey(key);
  };
  const pickDate = (key: string) => {
    if (isFuture(key)) return;
    setSelectedKey(key);
    setWeekStartKey(weekStartOf(key));
    setCalOpen(false);
  };
  const weekPrev = () => setWeekStartKey((w) => addDays(w, -7));
  const weekNext = () =>
    setWeekStartKey((w) => (w >= weekStartOf(todayKey) ? w : addDays(w, 7)));
  const toggleCal = () => {
    setMonthAnchor(monthFirstKey(selectedKey));
    setCalOpen((o) => !o);
  };
  const monthPrev = () => setMonthAnchor((m) => addMonth(m, -1));
  const monthNext = () =>
    setMonthAnchor((m) => (m >= monthFirstKey(todayKey) ? m : addMonth(m, 1)));

  // ---- mutations (optimistic + server action) ----
  const toggleHabit = (id: string) => {
    if (isFuture(selectedKey)) return;
    const key = ck(id, selectedKey);
    const turningOn = !done.has(key);
    setDone((prev) => {
      const next = new Set(prev);
      if (turningOn) next.add(key);
      else next.delete(key);
      return next;
    });
    if (turningOn && pulseOnComplete) {
      setPulsedId(id);
      if (pulseTimer.current) clearTimeout(pulseTimer.current);
      pulseTimer.current = setTimeout(() => setPulsedId(null), 460);
    }
    startTransition(async () => {
      await toggleCompletion(id, selectedKey, turningOn);
    });
  };

  const submitAdd = () => {
    const name = newName.trim();
    if (!name) return;
    const tempId = "temp-" + Math.random().toString(36).slice(2, 9);
    setHabits((prev) => [
      ...prev,
      { id: tempId, name, createdKey: todayKey, archivedKey: null },
    ]);
    setNewName("");
    startTransition(async () => {
      await addHabit(name);
    });
  };

  const removeHabit = (id: string) => {
    // Optimistically archive as of today so it drops out of today's list.
    setHabits((prev) =>
      prev.map((h) => (h.id === id ? { ...h, archivedKey: todayKey } : h)),
    );
    startTransition(async () => {
      await archiveHabit(id);
    });
  };

  const moodFor = (key: string) => {
    const loggedScore = moodMap.get(key);
    return {
      score: loggedScore ?? DEFAULT_MOOD,
      logged: loggedScore !== undefined,
    };
  };

  const rateMood = (score: number) => {
    if (isFuture(selectedKey)) return;
    const current = moodMap.get(selectedKey);
    const clearing = current === score;

    setMoodMap((prev) => {
      const next = new Map(prev);
      if (clearing) next.delete(selectedKey);
      else next.set(selectedKey, score);
      return next;
    });

    startTransition(async () => {
      if (clearing) await clearMood(selectedKey);
      else await setMood(selectedKey, score);
    });
  };

  // ---- derived view data ----
  const isToday = selectedKey === todayKey;
  const accentBorder = hexA(glow, 0.55);
  const glowSoft = hexA(glow, 0.4);

  const habitsForSel = habits.filter((h) => activeOn(h, selectedKey));
  const total = habitsForSel.length;
  const completed = habitsForSel.filter((h) =>
    done.has(ck(h.id, selectedKey)),
  ).length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const allComplete = total > 0 && completed === total;
  const g = pct / 100;
  const fillShadow =
    pct > 0 ? `0 0 ${7 + g * 24}px ${hexA(glow, 0.22 + g * 0.5)}` : "none";
  const pctColor = total === 0 ? "#39424F" : allComplete ? glow : "#EAF2FF";
  const pctGlow = allComplete ? "0 0 22px " + hexA(glow, 0.55) : "none";

  // Week strip cells
  const weekCells = [];
  for (let i = 0; i < 7; i++) {
    const key = addDays(weekStartKey, i);
    const future = isFuture(key);
    const isSel = key === selectedKey;
    const isTd = key === todayKey;
    const inten = intensity(future ? 0 : pctFor(key), accent, glow);
    let bg = "transparent",
      border = "1px solid rgba(59,130,246,0.09)",
      glw = "none",
      op = "1",
      cursor = "pointer",
      dowCol = "#4F5867",
      dayCol = "#9AA4B2",
      monCol = "#3C4452",
      barBg = inten.bg,
      barGlow = inten.glow;
    if (future) {
      op = "0.26";
      cursor = "not-allowed";
      border = "1px solid rgba(59,130,246,0.05)";
      barBg = "rgba(255,255,255,0.04)";
      barGlow = "none";
    } else if (isSel) {
      bg = hexA(accent, 0.14);
      border = "1px solid " + hexA(glow, 0.55);
      glw =
        "0 0 20px " + hexA(glow, 0.28) + ", inset 0 0 14px " + hexA(accent, 0.12);
      dowCol = glow;
      dayCol = "#EAF2FF";
      monCol = hexA(glow, 0.7);
    } else if (isTd) {
      border = "1px solid " + hexA(accent, 0.34);
      dayCol = "#CBD5E1";
      dowCol = "#6B7585";
    }
    weekCells.push({
      key,
      dowLabel: dowName(key),
      dayLabel: String(dayNum(key)).padStart(2, "0"),
      monLabel: monName(key),
      bg,
      border,
      glow: glw,
      op,
      cursor,
      dowCol,
      dayCol,
      monCol,
      barBg,
      barGlow,
      future,
    });
  }
  const wEnd = addDays(weekStartKey, 6);
  const sameMon = monName(weekStartKey) === monName(wEnd);
  const weekRangeLabel =
    monName(weekStartKey) +
    " " +
    dayNum(weekStartKey) +
    " – " +
    (sameMon ? dayNum(wEnd) : monName(wEnd) + " " + dayNum(wEnd));
  const canNext = weekStartKey < weekStartOf(todayKey);

  // Month popover grid
  const [my, mm] = monthAnchor.split("-").map(Number);
  const monthLabel = MONTH_NAMES[mm - 1] + " " + my;
  const firstDow = new Date(Date.UTC(my, mm - 1, 1, 12)).getUTCDay();
  const dim = new Date(Date.UTC(my, mm, 0, 12)).getUTCDate();
  type Cell = {
    label: string;
    bg: string;
    border: string;
    col: string;
    glow: string;
    op: string;
    cursor: string;
    key: string | null;
    future: boolean;
  };
  const monthGrid: Cell[] = [];
  for (let b = 0; b < firstDow; b++)
    monthGrid.push({
      label: "",
      bg: "transparent",
      border: "1px solid transparent",
      col: "transparent",
      glow: "none",
      op: "1",
      cursor: "default",
      key: null,
      future: false,
    });
  for (let d = 1; d <= dim; d++) {
    const key = monthAnchor.slice(0, 7) + "-" + String(d).padStart(2, "0");
    const future = isFuture(key);
    const isSel = key === selectedKey;
    const isTd = key === todayKey;
    let bg = "transparent",
      border = "1px solid rgba(59,130,246,0.07)",
      col = "#9AA4B2",
      glw = "none",
      op = "1",
      cursor = "pointer";
    if (future) {
      col = "#39424F";
      op = "0.4";
      cursor = "not-allowed";
      border = "1px solid transparent";
    } else if (isSel) {
      bg = hexA(accent, 0.22);
      border = "1px solid " + hexA(glow, 0.6);
      col = "#EAF2FF";
      glw = "0 0 12px " + hexA(glow, 0.35);
    } else if (isTd) {
      border = "1px solid " + hexA(accent, 0.4);
      col = "#CBD5E1";
    }
    monthGrid.push({
      label: String(d),
      bg,
      border,
      col,
      glow: glw,
      op,
      cursor,
      key,
      future,
    });
  }
  const canMonthNext = monthAnchor < monthFirstKey(todayKey);

  // Heatmap (5 weeks)
  const heatCols = [];
  const startWk = addDays(weekStartOf(todayKey), -7 * 4);
  for (let c = 0; c < 5; c++) {
    const colStart = addDays(startWk, 7 * c);
    const days = [];
    const moodDays = [];
    for (let i = 0; i < 7; i++) {
      const key = addDays(colStart, i);
      const future = isFuture(key);
      const dpct = future ? 0 : pctFor(key);
      const inten = intensity(dpct, accent, glow);
      let bg = inten.bg,
        border = inten.border,
        glw = inten.glow,
        op = "1";
      if (future) {
        bg = "rgba(255,255,255,0.015)";
        border = "1px solid rgba(59,130,246,0.04)";
        glw = "none";
        op = "0.5";
      }

      let ringBorder = border;
      let ringGlw = glw;
      if (key === todayKey) {
        ringBorder = "1px solid " + hexA(glow, 0.75);
        ringGlw = (glw === "none" ? "" : glw + ", ") + "0 0 0 1px " + hexA(glow, 0.3);
      }

      days.push({
        key,
        bg,
        border: ringBorder,
        glow: ringGlw,
        op,
        title: monName(key) + " " + dayNum(key) + " · " + dpct + "%",
      });

      // Mood heatmap cell
      const m = moodFor(key);
      let mBg = MOOD_COLORS[m.score as number] as string;
      let mBorder = "1px solid transparent";
      let mGlw = "none";
      let mOp = m.logged ? "1" : "0.4";
      let mTitle = `${monName(key)} ${dayNum(key)} · ${MOOD_LABELS[m.score]} · ${m.score}${m.logged ? "" : " (not logged)"}`;
      let mCursor = "default";

      if (future) {
        mBg = "rgba(255,255,255,0.015)";
        mBorder = "1px solid rgba(59,130,246,0.04)";
        mGlw = "none";
        mOp = "0.5";
        mTitle = `${monName(key)} ${dayNum(key)} · —`;
        mCursor = "not-allowed";
      }

      let mRingBorder = mBorder;
      let mRingGlw = mGlw;
      if (key === todayKey) {
        mRingBorder = "1px solid " + hexA(glow, 0.75);
        mRingGlw = (mGlw === "none" ? "" : mGlw + ", ") + "0 0 0 1px " + hexA(glow, 0.3);
      }

      moodDays.push({
        key,
        bg: mBg,
        border: mRingBorder,
        glow: mRingGlw,
        op: mOp,
        title: mTitle,
        cursor: mCursor,
      });
    }
    heatCols.push({ key: colStart, days, moodDays });
  }
  const heatLegend = [0, 22, 50, 80, 100].map((p) => intensity(p, accent, glow));
  const moodLegend = [1, 3, 5, 8, 10].map((s) => MOOD_COLORS[s as number] as string);

  // Weekly bars (displayed week)
  const weekBars = [];
  for (let i = 0; i < 7; i++) {
    const key = addDays(weekStartKey, i);
    const future = isFuture(key);
    const isSel = key === selectedKey;
    const bpct = future ? 0 : pctFor(key);
    const h = future ? 6 : 6 + Math.round((bpct / 100) * 66);
    let bg: string, glw: string;
    if (future) {
      bg = "rgba(255,255,255,0.03)";
      glw = "none";
    } else if (bpct === 0) {
      bg = "rgba(59,130,246,0.12)";
      glw = "none";
    } else {
      bg = "linear-gradient(180deg, " + glow + ", " + accent + ")";
      glw =
        bpct >= 100
          ? "0 0 12px " + hexA(glow, 0.5)
          : "0 0 7px " + hexA(glow, 0.25);
    }
    weekBars.push({
      key,
      h,
      bg,
      glow: glw,
      dowLetter: dowName(key).charAt(0),
      valLabel: future ? "" : bpct > 0 ? String(bpct) : "",
      valCol: isSel ? glow : "#5C6675",
      dayCol: isSel ? glow : key === todayKey ? "#9AA4B2" : "#4F5867",
    });
  }

  const hasStreak = streak > 0;
  const selLabel =
    (isToday ? "TODAY · " : "") +
    dowName(selectedKey) +
    " · " +
    monName(selectedKey) +
    " " +
    String(dayNum(selectedKey)).padStart(2, "0");
  const countStr =
    total === 0 ? "No habits tracked" : completed + " of " + total + " complete";

  // small hover helpers (accent/glow are fixed, so reset values are constant)
  const navEnter = (e: React.MouseEvent<HTMLElement>) => {
    e.currentTarget.style.borderColor = accentBorder;
    e.currentTarget.style.color = "#EAF2FF";
    e.currentTarget.style.background = "rgba(17,24,39,0.9)";
  };
  const navLeave = (e: React.MouseEvent<HTMLElement>) => {
    e.currentTarget.style.borderColor = "rgba(59,130,246,0.14)";
    e.currentTarget.style.color = "#8B95A4";
    e.currentTarget.style.background = "rgba(17,24,39,0.5)";
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        flex: 1,
        background:
          "radial-gradient(130% 90% at 50% -15%, rgba(45,212,255,0.07), rgba(10,14,26,0) 55%), #0A0E1A",
        color: "#E5E9F0",
        fontFamily: "'Geist', system-ui, -apple-system, sans-serif",
        WebkitFontSmoothing: "antialiased",
        padding: "44px 20px 96px",
      }}
    >
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        {/* Header */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            paddingBottom: 28,
            borderBottom: "1px solid rgba(59,130,246,0.10)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <span
              style={{
                width: 11,
                height: 24,
                display: "inline-block",
                borderRadius: 2,
                background: `linear-gradient(180deg, ${glow}, ${accent})`,
                boxShadow: `0 0 14px ${glowSoft}`,
              }}
            />
            <span
              style={{
                fontSize: 21,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                color: "#F1F5FB",
              }}
            >
              Momentum
            </span>
          </div>
          <span
            suppressHydrationWarning
            style={{
              fontFamily: "'Geist Mono', monospace",
              fontSize: 12.5,
              letterSpacing: "0.04em",
              color: "#5C6675",
            }}
          >
            {nowStr}
          </span>
        </header>

        {/* Week navigation */}
        <div style={{ marginTop: 26 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              onClick={weekPrev}
              onMouseEnter={navEnter}
              onMouseLeave={navLeave}
              title="Previous week"
              style={navBtn}
            >
              <ChevronLeft />
            </button>
            <span
              style={{
                flex: 1,
                textAlign: "center",
                fontFamily: "'Geist Mono', monospace",
                fontSize: 12,
                letterSpacing: "0.14em",
                color: "#8B95A4",
              }}
            >
              {weekRangeLabel}
            </span>
            <button
              onClick={canNext ? weekNext : undefined}
              onMouseEnter={canNext ? navEnter : undefined}
              onMouseLeave={canNext ? navLeave : undefined}
              title="Next week"
              style={{
                ...navBtn,
                opacity: canNext ? 1 : 0.3,
                cursor: canNext ? "pointer" : "not-allowed",
              }}
            >
              <ChevronRight />
            </button>

            <div style={{ position: "relative", flex: "0 0 auto" }}>
              <button
                onClick={toggleCal}
                title="Open calendar"
                style={{ ...navBtn, color: calOpen ? glow : "#8B95A4" }}
              >
                <CalendarIcon />
              </button>
              {calOpen && (
                <>
                  <div
                    onClick={() => setCalOpen(false)}
                    style={{ position: "fixed", inset: 0, zIndex: 40 }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      right: 0,
                      top: "calc(100% + 10px)",
                      zIndex: 50,
                      width: 300,
                      padding: "16px 16px 18px",
                      borderRadius: 14,
                      background: "#0E1424",
                      border: "1px solid rgba(59,130,246,0.22)",
                      boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 14,
                      }}
                    >
                      <button onClick={monthPrev} style={calNavBtn}>
                        <ChevronLeft small />
                      </button>
                      <span
                        style={{
                          fontFamily: "'Geist Mono', monospace",
                          fontSize: 12,
                          letterSpacing: "0.12em",
                          color: "#C7D0DC",
                        }}
                      >
                        {monthLabel}
                      </span>
                      <button
                        onClick={canMonthNext ? monthNext : undefined}
                        style={{
                          ...calNavBtn,
                          opacity: canMonthNext ? 1 : 0.3,
                          cursor: canMonthNext ? "pointer" : "not-allowed",
                        }}
                      >
                        <ChevronRight small />
                      </button>
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(7,1fr)",
                        gap: 4,
                        marginBottom: 6,
                      }}
                    >
                      {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                        <span key={i} style={calDowStyle}>
                          {d}
                        </span>
                      ))}
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(7,1fr)",
                        gap: 4,
                      }}
                    >
                      {monthGrid.map((c, i) => (
                        <div
                          key={i}
                          onClick={
                            c.key && !c.future
                              ? () => pickDate(c.key as string)
                              : undefined
                          }
                          style={{
                            aspectRatio: "1",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: 7,
                            fontFamily: "'Geist Mono', monospace",
                            fontSize: 11.5,
                            background: c.bg,
                            border: c.border,
                            color: c.col,
                            boxShadow: c.glow,
                            opacity: c.op,
                            cursor: c.cursor,
                            transition: "background .12s",
                          }}
                        >
                          {c.label}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Week strip */}
          <div
            style={{
              marginTop: 12,
              display: "grid",
              gridTemplateColumns: "repeat(7,1fr)",
              gap: 7,
            }}
          >
            {weekCells.map((d) => (
              <div
                key={d.key}
                onClick={d.future ? undefined : () => select(d.key)}
                style={{
                  padding: "9px 0 8px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 5,
                  borderRadius: 9,
                  background: d.bg,
                  border: d.border,
                  boxShadow: d.glow,
                  opacity: d.op,
                  cursor: d.cursor,
                  transition: "background .18s, box-shadow .25s, border-color .18s",
                }}
              >
                <span
                  style={{
                    fontFamily: "'Geist Mono', monospace",
                    fontSize: 10,
                    letterSpacing: "0.12em",
                    color: d.dowCol,
                  }}
                >
                  {d.dowLabel}
                </span>
                <span
                  style={{
                    fontFamily: "'Geist Mono', monospace",
                    fontSize: 18,
                    fontWeight: 500,
                    lineHeight: 1,
                    color: d.dayCol,
                  }}
                >
                  {d.dayLabel}
                </span>
                <span
                  style={{
                    fontFamily: "'Geist Mono', monospace",
                    fontSize: 9,
                    letterSpacing: "0.1em",
                    color: d.monCol,
                  }}
                >
                  {d.monLabel}
                </span>
                <span
                  style={{
                    marginTop: 2,
                    width: 18,
                    height: 3,
                    borderRadius: 99,
                    background: d.barBg,
                    boxShadow: d.barGlow,
                  }}
                />
              </div>
            ))}
          </div>
        </div>



        {/* Selected-day progress card */}
        <section
          style={{
            marginTop: 18,
            padding: "22px 24px 24px",
            borderRadius: 14,
            background: "#111827",
            border: "1px solid rgba(59,130,246,0.12)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 11,
                  letterSpacing: "0.16em",
                  color: "#5C6675",
                }}
              >
                {selLabel}
              </div>
              <div
                style={{
                  marginTop: 7,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 14, color: "#9AA4B2" }}>{countStr}</span>
                {allComplete && (
                  <span
                    style={{
                      fontFamily: "'Geist Mono', monospace",
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: "0.14em",
                      color: "#0A0E1A",
                      background: glow,
                      padding: "3px 9px",
                      borderRadius: 99,
                      boxShadow: `0 0 16px ${glowSoft}`,
                    }}
                  >
                    ALL COMPLETE
                  </span>
                )}
              </div>
            </div>
            <div
              style={{
                fontFamily: "'Geist Mono', monospace",
                fontSize: 52,
                fontWeight: 500,
                lineHeight: 0.85,
                letterSpacing: "-0.02em",
                color: pctColor,
                textShadow: pctGlow,
              }}
            >
              {pct}
              <span style={{ fontSize: 24, color: "#3F4858", textShadow: "none" }}>
                %
              </span>
            </div>
          </div>
          <div
            style={{
              marginTop: 20,
              height: 10,
              borderRadius: 99,
              background: "rgba(59,130,246,0.08)",
              border: "1px solid rgba(59,130,246,0.10)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${pct}%`,
                borderRadius: 99,
                background: `linear-gradient(90deg, ${accent}, ${glow})`,
                boxShadow: fillShadow,
                transition: "width .6s cubic-bezier(.4,0,.2,1), box-shadow .6s",
              }}
            />
          </div>
        </section>

        {/* Mood input */}
        <section style={{ marginTop: 32 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 12,
            }}
          >
            <div
              style={{
                fontSize: 16,
                fontWeight: 600,
                letterSpacing: "-0.01em",
                color: "#F1F5FB",
              }}
            >
              How was {isToday ? "today" : `${monName(selectedKey)} ${dayNum(selectedKey)}`}?
            </div>
            <div
              style={{
                fontFamily: "'Geist Mono', monospace",
                fontSize: 10,
                letterSpacing: "0.12em",
                color: "#8B95A4",
              }}
            >
              {(() => {
                const m = moodFor(selectedKey);
                if (!m.logged) return "NOT RATED";
                return `${MOOD_LABELS[m.score]} · ${m.score}`;
              })()}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              gap: 6,
              opacity: isFuture(selectedKey) ? 0.3 : 1,
              pointerEvents: isFuture(selectedKey) ? "none" : "auto",
              cursor: isFuture(selectedKey) ? "not-allowed" : "auto",
            }}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => {
              const isSelected = moodFor(selectedKey).logged && moodFor(selectedKey).score === score;
              const color = MOOD_COLORS[score as number] as string;
              const textColor = isSelected ? (score >= 8 ? "#0A0E1A" : "#EAF2FF") : "#8B95A4";

              return (
                <button
                  key={score}
                  onClick={() => rateMood(score)}
                  style={{
                    flex: 1,
                    height: 42,
                    borderRadius: 9,
                    background: isSelected ? color : "rgba(17,24,39,0.5)",
                    border: isSelected ? `1px solid ${color}` : "1px solid rgba(59,130,246,0.14)",
                    color: textColor,
                    boxShadow: isSelected ? `0 0 14px ${hexA(color as string, 0.4)}` : "none",
                    fontFamily: "'Geist Mono', monospace",
                    fontSize: 13,
                    fontWeight: isSelected ? 600 : 400,
                    cursor: "pointer",
                    transition: "all .2s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = accentBorder;
                      e.currentTarget.style.color = "#EAF2FF";
                      e.currentTarget.style.background = "rgba(17,24,39,0.9)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = "rgba(59,130,246,0.14)";
                      e.currentTarget.style.color = "#8B95A4";
                      e.currentTarget.style.background = "rgba(17,24,39,0.5)";
                    }
                  }}
                >
                  {score}
                </button>
              );
            })}
          </div>
        </section>

        {/* Habit list */}
        <section style={{ marginTop: 22 }}>
          {total > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {habitsForSel.map((h) => {
                const isDone = done.has(ck(h.id, selectedKey));
                let nameCol = "#8B95A4",
                  rowBg = "rgba(255,255,255,0.012)",
                  rowBorder = "1px solid rgba(59,130,246,0.06)",
                  boxBg = "transparent",
                  boxBorder = "1px solid rgba(148,163,184,0.28)",
                  boxGlow = "none";
                let checkOp = "0";
                if (isDone) {
                  nameCol = "#EAF2FF";
                  rowBg = hexA(accent, 0.07);
                  rowBorder = "1px solid " + hexA(accent, 0.3);
                  boxBg = "linear-gradient(135deg, " + accent + ", " + glow + ")";
                  boxBorder = "1px solid " + hexA(glow, 0.5);
                  boxGlow = "0 0 14px " + hexA(glow, 0.45);
                  checkOp = "1";
                }
                return (
                  <div
                    key={h.id}
                    onClick={() => toggleHabit(h.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      padding: "15px 16px 15px 18px",
                      borderRadius: 11,
                      background: rowBg,
                      border: rowBorder,
                      cursor: "pointer",
                      transition: "background .2s, border-color .2s",
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        fontSize: 15.5,
                        fontWeight: 450,
                        letterSpacing: "-0.01em",
                        color: nameCol,
                        transition: "color .2s",
                      }}
                    >
                      {h.name}
                    </span>
                    {isToday && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeHabit(h.id);
                        }}
                        title="Remove habit"
                        style={{
                          width: 26,
                          height: 26,
                          flex: "0 0 auto",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          border: "none",
                          background: "transparent",
                          color: "#3F4858",
                          cursor: "pointer",
                          borderRadius: 7,
                          transition: "color .15s, background .15s",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = "#94A3B8";
                          e.currentTarget.style.background =
                            "rgba(148,163,184,0.08)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = "#3F4858";
                          e.currentTarget.style.background = "transparent";
                        }}
                      >
                        <CloseIcon />
                      </button>
                    )}
                    <span
                      style={{
                        width: 27,
                        height: 27,
                        flex: "0 0 auto",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 8,
                        background: boxBg,
                        border: boxBorder,
                        boxShadow: boxGlow,
                        animation:
                          pulsedId === h.id ? "checkpop .42s ease" : "none",
                        transition:
                          "background .2s, border-color .2s, box-shadow .25s",
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                        style={{ opacity: checkOp, transition: "opacity .15s" }}
                      >
                        <path
                          d="M3 8.5L6.4 12L13 4.5"
                          stroke="#0A0E1A"
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {total === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "46px 20px 40px",
                borderRadius: 14,
                border: "1px dashed rgba(59,130,246,0.18)",
                background: "rgba(17,24,39,0.4)",
              }}
            >
              <div
                style={{
                  width: 54,
                  height: 54,
                  margin: "0 auto 18px",
                  borderRadius: 14,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid rgba(45,212,255,0.30)",
                  background: "rgba(45,212,255,0.06)",
                  boxShadow: "0 0 22px rgba(45,212,255,0.12)",
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 5V19M5 12H19"
                    stroke={glow}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div
                style={{
                  fontSize: 17,
                  fontWeight: 600,
                  color: "#E5E9F0",
                  letterSpacing: "-0.01em",
                }}
              >
                No habits yet
              </div>
              <div
                style={{
                  marginTop: 7,
                  fontSize: 14,
                  color: "#6B7585",
                  maxWidth: 300,
                  marginLeft: "auto",
                  marginRight: "auto",
                  lineHeight: 1.5,
                }}
              >
                {isToday
                  ? "Add your first habit below to start building momentum."
                  : "Nothing was tracked on this day."}
              </div>
            </div>
          )}

          {isToday && (
            <div style={{ display: "flex", gap: 9, marginTop: 11 }}>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitAdd();
                }}
                placeholder="Add a habit…"
                style={{
                  flex: 1,
                  padding: "14px 16px",
                  borderRadius: 11,
                  background: "rgba(17,24,39,0.55)",
                  border: "1px dashed rgba(59,130,246,0.22)",
                  color: "#E5E9F0",
                  fontFamily: "'Geist', sans-serif",
                  fontSize: 15,
                  outline: "none",
                  transition: "border-color .18s, background .18s",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = accentBorder;
                  e.currentTarget.style.background = "rgba(17,24,39,0.9)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = "rgba(59,130,246,0.22)";
                  e.currentTarget.style.background = "rgba(17,24,39,0.55)";
                }}
              />
              <button
                onClick={submitAdd}
                style={{
                  flex: "0 0 auto",
                  padding: "0 20px",
                  borderRadius: 11,
                  border: `1px solid ${accentBorder}`,
                  background: hexA(accent, 0.16),
                  color: "#DCEBFF",
                  fontFamily: "'Geist', sans-serif",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "background .18s, box-shadow .18s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = hexA(accent, 0.28);
                  e.currentTarget.style.boxShadow = `0 0 18px ${glowSoft}`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = hexA(accent, 0.16);
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                Add
              </button>
            </div>
          )}
        </section>

        {/* Consistency */}
        <section style={{ marginTop: 40 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              marginBottom: 16,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  letterSpacing: "-0.01em",
                  color: "#F1F5FB",
                }}
              >
                Consistency
              </div>
              <div
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.16em",
                  color: "#5C6675",
                  marginTop: 4,
                }}
              >
                LAST 5 WEEKS
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                padding: "9px 14px",
                borderRadius: 11,
                background: hasStreak ? hexA(accent, 0.1) : "rgba(255,255,255,0.02)",
                border: `1px solid ${hasStreak ? hexA(glow, 0.4) : "rgba(59,130,246,0.12)"
                  }`,
                boxShadow: hasStreak ? "0 0 18px " + hexA(glow, 0.18) : "none",
              }}
            >
              <svg width="13" height="16" viewBox="0 0 14 16" fill="none">
                <path
                  d="M7 1C7 4 3 5 3 9.2C3 12.4 4.8 15 7 15C9.2 15 11 12.4 11 9.2C11 7.6 10.1 6.6 9.6 6.1C9.6 8 8 8.4 8 6.8C8 4.4 7 3 7 1Z"
                  fill={hasStreak ? glow : "#3F4858"}
                />
              </svg>
              <span
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 18,
                  fontWeight: 600,
                  lineHeight: 1,
                  color: hasStreak ? glow : "#5C6675",
                }}
              >
                {streak}
              </span>
              <span
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.12em",
                  color: "#7A8494",
                }}
              >
                DAY STREAK
              </span>
            </div>
          </div>

          {/* Heatmap */}
          <div
            style={{
              padding: "20px 22px",
              borderRadius: 14,
              background: "#111827",
              border: "1px solid rgba(59,130,246,0.12)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <span
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.16em",
                  color: "#5C6675",
                }}
              >
                COMPLETION HEATMAP
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={legendLabel}>LESS</span>
                <div style={{ display: "flex", gap: 3 }}>
                  {heatLegend.map((l, i) => (
                    <div
                      key={i}
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: 3,
                        background: l.bg,
                        border: l.border,
                        boxShadow: l.glow,
                      }}
                    />
                  ))}
                </div>
                <span style={legendLabel}>MORE</span>
              </div>
            </div>
            <div
              className="mtm-strip"
              style={{
                marginTop: 16,
                display: "flex",
                gap: 5,
                overflowX: "auto",
                paddingBottom: 4,
              }}
            >
              {heatCols.map((col) => (
                <div
                  key={col.key}
                  style={{ display: "flex", flexDirection: "column", gap: 5 }}
                >
                  {col.days.map((d) => (
                    <div
                      key={d.key}
                      title={d.title}
                      style={{
                        width: 15,
                        height: 15,
                        flex: "0 0 auto",
                        borderRadius: 3,
                        background: d.bg,
                        border: d.border,
                        boxShadow: d.glow,
                        opacity: d.op,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Mood Heatmap */}
          <div
            style={{
              marginTop: 14,
              padding: "20px 22px",
              borderRadius: 14,
              background: "#111827",
              border: "1px solid rgba(59,130,246,0.12)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <span
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.16em",
                  color: "#5C6675",
                }}
              >
                MOOD HEATMAP
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={legendLabel}>LOW</span>
                <div style={{ display: "flex", gap: 3 }}>
                  {moodLegend.map((bg, i) => (
                    <div
                      key={i}
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: 3,
                        background: bg ?? "transparent",
                        border: "1px solid transparent",
                      }}
                    />
                  ))}
                </div>
                <span style={legendLabel}>HIGH</span>
              </div>
            </div>
            <div
              className="mtm-strip"
              style={{
                marginTop: 16,
                display: "flex",
                gap: 5,
                overflowX: "auto",
                paddingBottom: 4,
              }}
            >
              {heatCols.map((col) => (
                <div
                  key={col.key}
                  style={{ display: "flex", flexDirection: "column", gap: 5 }}
                >
                  {col.moodDays.map((d) => (
                    <div
                      key={d.key}
                      title={d.title}
                      style={{
                        width: 15,
                        height: 15,
                        flex: "0 0 auto",
                        borderRadius: 3,
                        background: d.bg,
                        border: d.border,
                        boxShadow: d.glow,
                        opacity: d.op,
                        cursor: d.cursor,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Weekly bars */}
          <div
            style={{
              marginTop: 14,
              padding: "20px 22px 22px",
              borderRadius: 14,
              background: "#111827",
              border: "1px solid rgba(59,130,246,0.12)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.16em",
                  color: "#5C6675",
                }}
              >
                WEEKLY COMPLETION
              </span>
              <span
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.08em",
                  color: "#4F5867",
                }}
              >
                {weekRangeLabel}
              </span>
            </div>
            <div
              style={{
                marginTop: 18,
                display: "flex",
                alignItems: "flex-end",
                gap: 10,
                height: 100,
              }}
            >
              {weekBars.map((b) => (
                <div
                  key={b.key}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 7,
                    height: "100%",
                    justifyContent: "flex-end",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Geist Mono', monospace",
                      fontSize: 9,
                      color: b.valCol,
                    }}
                  >
                    {b.valLabel}
                  </span>
                  <div
                    style={{
                      width: "100%",
                      maxWidth: 30,
                      height: b.h,
                      borderRadius: "5px 5px 3px 3px",
                      background: b.bg,
                      boxShadow: b.glow,
                      transition: "height .5s cubic-bezier(.4,0,.2,1)",
                    }}
                  />
                  <span
                    style={{
                      fontFamily: "'Geist Mono', monospace",
                      fontSize: 10,
                      color: b.dayCol,
                    }}
                  >
                    {b.dowLetter}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Weekly summary (disabled placeholder) */}
        <section
          style={{
            marginTop: 34,
            padding: "18px 20px",
            borderRadius: 14,
            border: "1px dashed rgba(59,130,246,0.14)",
            background: "rgba(17,24,39,0.35)",
            display: "flex",
            alignItems: "center",
            gap: 16,
            opacity: 0.72,
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              flex: "0 0 auto",
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid rgba(45,212,255,0.22)",
              background: "rgba(45,212,255,0.05)",
            }}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3L13.6 8.2L19 9L13.6 9.8L12 15L10.4 9.8L5 9L10.4 8.2L12 3Z"
                fill={glow}
                opacity="0.85"
              />
              <circle cx="18.5" cy="17.5" r="1.6" fill={glow} opacity="0.6" />
              <circle cx="6" cy="16" r="1.1" fill={glow} opacity="0.5" />
            </svg>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{ fontSize: 14.5, fontWeight: 600, color: "#C7D0DC" }}>
                Weekly summary
              </span>
              <span
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: 9,
                  fontWeight: 600,
                  letterSpacing: "0.14em",
                  color: "#5C6675",
                  border: "1px solid rgba(92,102,117,0.4)",
                  padding: "2px 7px",
                  borderRadius: 99,
                }}
              >
                SOON
              </span>
            </div>
            <div style={{ marginTop: 3, fontSize: 13, color: "#5C6675" }}>
              AI-generated insights across your habits and mood.
            </div>
          </div>
          <button
            disabled
            style={{
              flex: "0 0 auto",
              padding: "10px 16px",
              borderRadius: 9,
              border: "1px solid rgba(92,102,117,0.28)",
              background: "rgba(255,255,255,0.02)",
              color: "#4B5563",
              fontFamily: "'Geist', sans-serif",
              fontSize: 13,
              fontWeight: 500,
              cursor: "not-allowed",
            }}
          >
            Generate
          </button>
        </section>
      </div>
    </div>
  );
}

// ---- shared inline style objects & small SVG components ----
const navBtn: React.CSSProperties = {
  width: 34,
  height: 34,
  flex: "0 0 auto",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 9,
  border: "1px solid rgba(59,130,246,0.14)",
  background: "rgba(17,24,39,0.5)",
  color: "#8B95A4",
  cursor: "pointer",
  transition: "border-color .15s, color .15s, background .15s",
};

const calNavBtn: React.CSSProperties = {
  width: 28,
  height: 28,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 7,
  border: "1px solid rgba(59,130,246,0.14)",
  background: "transparent",
  color: "#8B95A4",
  cursor: "pointer",
};

const calDowStyle: React.CSSProperties = {
  textAlign: "center",
  fontFamily: "'Geist Mono', monospace",
  fontSize: 9,
  letterSpacing: "0.06em",
  color: "#3F4858",
};

const legendLabel: React.CSSProperties = {
  fontFamily: "'Geist Mono', monospace",
  fontSize: 9,
  letterSpacing: "0.08em",
  color: "#4F5867",
};

function ChevronLeft({ small }: { small?: boolean }) {
  const s = small ? 12 : 14;
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
      <path
        d="M10 3L5 8L10 13"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function ChevronRight({ small }: { small?: boolean }) {
  const s = small ? 12 : 14;
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
      <path
        d="M6 3L11 8L6 13"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function CalendarIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none">
      <rect
        x="2.5"
        y="3.5"
        width="13"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M2.5 7H15.5M6 2V5M12 2V5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
      <path
        d="M1 1L13 13M13 1L1 13"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
