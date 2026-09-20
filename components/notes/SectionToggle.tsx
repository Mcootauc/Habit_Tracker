"use client";

type Section = "habits" | "notes";

interface SectionToggleProps {
  value: Section;
  onChange: (value: Section) => void;
}

const OPTIONS: { key: Section; label: string }[] = [
  { key: "habits", label: "Habits" },
  { key: "notes", label: "Notes" },
];

export function SectionToggle({ value, onChange }: SectionToggleProps) {
  return (
    <div
      role="tablist"
      aria-label="Section"
      className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.03] p-0.5"
    >
      {OPTIONS.map((opt) => {
        const active = opt.key === value;
        return (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.key)}
            className={[
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-white/[0.08] text-foreground"
                : "text-foreground/45 hover:text-foreground/80",
            ].join(" ")}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
