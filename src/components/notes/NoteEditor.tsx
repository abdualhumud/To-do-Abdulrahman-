"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Pin, PinOff, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { NOTE_COLORS, NOTE_MAX_CHARS, deleteNote, updateNote, type Note } from "@/lib/notes";
import { fmtDateTime, useLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SAVE_DELAY_MS = 500;

interface Props {
  note: Note;
  onBack: () => void;
}

/** Edits one note. Typing is held in a local draft and saved shortly after you pause (the sync follows a second later). */
export function NoteEditor({ note, onBack }: Props) {
  const t = useT();
  const lang = useLang();
  // While there are unsaved keystrokes the draft wins; otherwise the stored text (incl. edits synced from another device) is shown.
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<string | null>(null);
  const idRef = useRef(note.id);

  const text = draft ?? note.body;

  function flush() {
    clearTimeout(timer.current);
    if (pending.current !== null) {
      updateNote(idRef.current, { body: pending.current });
      pending.current = null;
      setDraft(null);
    }
  }

  // Leaving the page or switching notes never loses keystrokes; an empty note is not kept.
  useEffect(() => {
    const id = note.id;
    idRef.current = id;
    return () => {
      clearTimeout(timer.current);
      if (pending.current !== null) updateNote(id, { body: pending.current });
      pending.current = null;
    };
  }, [note.id]);

  function onChange(value: string) {
    const v = value.slice(0, NOTE_MAX_CHARS);
    setDraft(v);
    pending.current = v;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  }

  function handleBack() {
    flush();
    onBack();
  }

  function handleDelete() {
    if (text.trim() && !confirm(t("Delete this note?"))) return;
    clearTimeout(timer.current);
    pending.current = null;
    deleteNote(note.id);
    toast.success(t("Note deleted"));
    onBack();
  }

  return (
    <div className="card flex flex-col h-full min-h-0 overflow-hidden">
      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-base">
        <button onClick={handleBack} className="md:hidden w-11 h-11 rounded-xl flex items-center justify-center text-secondary-fg hover:bg-secondary" aria-label={t("Back to notes")}>
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <span className="flex-1 min-w-0 text-xs text-muted-fg truncate ps-1">
          {draft !== null ? <span className="inline-flex items-center gap-1"><span className="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin" aria-hidden /><span className="hidden sm:inline">{t("Saving…")}</span></span> : (
            <span className="inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-success flex-shrink-0" /> <span className="hidden sm:inline">{t("Saved")} · {fmtDateTime(new Date(note.updated_at), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }, lang)}</span>
            </span>
          )}
        </span>
        <div className="flex items-center gap-1" role="group" aria-label={t("Note color")}>
          {NOTE_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => updateNote(note.id, { color: note.color === c ? null : c })}
              className="w-7 h-7 flex items-center justify-center"
              aria-label={t("Note color")}
              aria-pressed={note.color === c}
            >
              <span className={cn("w-4 h-4 rounded-full border-2", note.color === c ? "border-base-fg" : "border-transparent")} style={{ background: c }} />
            </button>
          ))}
        </div>
        <button
          onClick={() => updateNote(note.id, { pinned: !note.pinned })}
          className={cn("w-11 h-11 md:w-9 md:h-9 rounded-xl flex items-center justify-center hover:bg-secondary", note.pinned ? "text-primary" : "text-secondary-fg")}
          aria-label={note.pinned ? t("Unpin") : t("Pin")}
          aria-pressed={!!note.pinned}
        >
          {note.pinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
        </button>
        <button onClick={handleDelete} className="w-11 h-11 md:w-9 md:h-9 rounded-xl flex items-center justify-center text-secondary-fg hover:bg-red-50 hover:text-danger dark:hover:bg-red-900/20" aria-label={t("Delete note")}>
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <textarea
        key={note.id}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        onBlur={flush}
        dir="auto"
        autoFocus={note.body === ""}
        maxLength={NOTE_MAX_CHARS}
        placeholder={t("Start typing…")}
        aria-label={t("Note")}
        className="flex-1 min-h-0 w-full resize-none bg-transparent p-4 text-base leading-relaxed text-base-fg outline-none placeholder:text-muted-fg"
      />
      <div className="px-4 py-1.5 border-t border-base text-[11px] text-muted-fg flex justify-between">
        <span>{t("{n} characters", { n: text.length })}</span>
        {text.length >= NOTE_MAX_CHARS * 0.95 && <span className="text-warning">{t("Limit reached")}</span>}
      </div>
    </div>
  );
}
