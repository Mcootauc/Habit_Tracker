"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { MarkdownBody } from "./MarkdownBody";

interface PostEditorProps {
  mode: "create" | "edit";
  initialTitle?: string;
  initialContent?: string;
  initialStarred?: boolean;
  backHref: string;
  onSave: (data: { title: string; content: string; starred: boolean }) => Promise<void>;
}

export function PostEditor({
  mode,
  initialTitle = "",
  initialContent = "",
  initialStarred = false,
  backHref,
  onSave,
}: PostEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [starred, setStarred] = useState(initialStarred);
  const [mobileTab, setMobileTab] = useState<"write" | "preview">("write");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Title is required.");
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      await onSave({ title: trimmedTitle, content: content.trim(), starred });
    } catch (err: any) {
      setError(err.message || "Failed to save.");
      setIsSaving(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-57px)] flex-col">
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 pb-24 pt-8 sm:px-6">
        {error && (
          <div className="mb-4 rounded-md bg-red-500/10 p-3 text-sm text-red-500">
            {error}
          </div>
        )}
        <div className="mb-6 flex items-center gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled"
            className="w-full border-none bg-transparent text-3xl font-semibold text-foreground placeholder:text-foreground/25 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setStarred((s) => !s)}
            aria-label={starred ? "Unstar" : "Star"}
            aria-pressed={starred}
            className="shrink-0 rounded-md p-1.5 text-foreground/30 transition-colors hover:text-[#3B82F6]"
          >
            <Star size={20} fill={starred ? "#3B82F6" : "none"} className={starred ? "text-[#3B82F6]" : ""} />
          </button>
        </div>

        {/* Mobile tabs */}
        <div className="mb-3 flex gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-0.5 sm:hidden">
          {(["write", "preview"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMobileTab(tab)}
              className={[
                "flex-1 rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                mobileTab === tab
                  ? "bg-white/[0.08] text-foreground"
                  : "text-foreground/45",
              ].join(" ")}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Split editor (desktop) / single pane with tabs (mobile) */}
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-white/10">
          <div className={mobileTab === "write" ? "block sm:pr-6" : "hidden sm:block sm:pr-6"}>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write in markdown…"
              spellCheck={false}
              className="h-[60vh] w-full resize-none border-none bg-transparent font-mono text-sm leading-relaxed text-foreground/85 placeholder:text-foreground/25 focus:outline-none"
            />
          </div>
          <div className={mobileTab === "preview" ? "block sm:pl-6" : "hidden sm:block sm:pl-6"}>
            <div className="h-[60vh] overflow-y-auto">
              {content ? (
                <MarkdownBody content={content} />
              ) : (
                <p className="text-sm text-foreground/30">Nothing to preview yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sticky bottom bar */}
      <div className="sticky bottom-0 border-t border-white/10 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => router.push(backHref)}
            disabled={isSaving}
            className="rounded-lg px-4 py-2 text-sm font-medium text-foreground/60 transition-colors hover:bg-white/[0.05] hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4f8ff8] disabled:opacity-50"
          >
            {isSaving ? "Saving…" : mode === "create" ? "Save Post" : "Update Post"}
          </button>
        </div>
      </div>
    </div>
  );
}
