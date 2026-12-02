"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { NotebookPen, Pin, Plus, Search } from "lucide-react";
import { NoteEditor } from "@/components/notes/NoteEditor";
import { createNote, deleteNote, splitNote, useNotes } from "@/lib/notes";
import { dateLocale, fmtDate, useLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function NotesPage() {
  const t = useT();
  const lang = useLang();
  const notes = useNotes();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [wide, setWide] = useState(() => (typeof window === "undefined" ? true : window.matchMedia("(min-width: 768px)").matches));
  const notesRef = useRef(notes);
  useEffect(() => {
    notesRef.current = notes;
  });

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? notes.filter((n) => n.body.toLowerCase().includes(q)) : notes;
  }, [notes, query]);

  // On a wide screen something is always open (the first note); on a phone the list shows until you pick one.
  const selected = notes.find((n) => n.id === selectedId) ?? (wide ? filtered[0] : undefined) ?? null;

  function dropIfEmpty(id: string | null) {
    const n = id ? notesRef.current.find((x) => x.id === id) : undefined;
    if (n && n.body.trim() === "") deleteNote(n.id);
  }

  function select(id: string | null) {
    if (selected && selected.id !== id) dropIfEmpty(selected.id);
    setSelectedId(id);
  }

  function addNote() {
    if (selected) dropIfEmpty(selected.id);
    const id = createNote("");
    if (id) {
      setQuery("");
      setSelectedId(id);
    }
  }

  function when(iso: string): string {
    const d = new Date(iso);
    return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString(dateLocale(lang), { hour: "2-digit", minute: "2-digit" }) : fmtDate(d, { day: "numeric", month: "short" }, lang);
  }

  const showList = wide || !selected;
  const showEditor = wide || !!selected;

  return (
    <div className="max-w-5xl mx-auto h-[calc(100dvh-13rem)] md:h-[calc(100dvh-8.5rem)] flex flex-col gap-3 md:gap-4 md:flex-row">
      {showList && (
        <section className="md:w-80 md:flex-shrink-0 flex flex-col min-h-0 flex-1 md:flex-none" aria-label={t("Notes")}>
          <div className="flex items-center gap-2 mb-3">
            <h1 className="flex-1 text-xl font-bold text-base-fg flex items-center gap-2">
              <NotebookPen className="w-5 h-5 text-primary" /> {t("Notes")}
            </h1>
            <button onClick={addNote} className="btn-primary h-11 md:h-9 px-3.5" aria-label={t("New note")}>
              <Plus className="w-4 h-4" /> <span className="hidden sm:inline">{t("New note")}</span>
            </button>
          </div>
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-muted-fg absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search notes…")} aria-label={t("Search notes…")} dir="auto" className="input-base ps-9" />
          </div>

          <ul className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2 pb-2">
            {filtered.map((n) => {
              const { title, preview } = splitNote(n.body);
              const active = selected?.id === n.id;
              return (
                <li key={n.id}>
                  <button
                    onClick={() => select(n.id)}
                    className={cn("w-full text-start card p-3 min-h-[64px] transition-colors border-s-4", active ? "bg-accent border-primary" : "hover:bg-secondary")}
                    style={n.color ? { borderInlineStartColor: n.color } : undefined}
                    aria-current={active}
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex-1 min-w-0 font-semibold text-sm text-base-fg truncate" dir="auto">{title || t("Empty note")}</span>
                      {n.pinned && <Pin className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                    </div>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-xs text-muted-fg flex-shrink-0">{when(n.updated_at)}</span>
                      <span className="text-xs text-secondary-fg truncate" dir="auto">{preview}</span>
                    </div>
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && (
              <li className="card p-8 text-center text-sm text-secondary-fg">
                {notes.length === 0 ? t("No notes yet. Tap New note — it syncs to your other devices.") : t("No notes match your search")}
              </li>
            )}
          </ul>
        </section>
      )}

      {showEditor && (
        <section className="flex-1 min-w-0 min-h-0">
          {selected ? (
            <NoteEditor key={selected.id} note={selected} onBack={() => setSelectedId(null)} />
          ) : (
            <div className="card h-full flex items-center justify-center text-sm text-muted-fg p-8 text-center">{t("Select a note or create a new one")}</div>
          )}
        </section>
      )}
    </div>
  );
}
