"use client";

/** Notes: stored like everything else (encrypted, local-first) and synced as `note:<id>` records. */

import { useMemo, useSyncExternalStore } from "react";
import { getStoreVersion, localNotes, localUser, subscribeStore } from "@/lib/local-store";

export interface Note {
  id: string;
  user_id: string;
  body: string;
  pinned?: boolean;
  color?: string | null;
  created_at: string;
  updated_at: string;
}

export const NOTE_MAX_CHARS = 10_000;
export const NOTE_COLORS = ["#f59e0b", "#22c55e", "#3b82f6", "#ec4899", "#8b5cf6"] as const;

const nowIso = () => new Date().toISOString();

/** Pinned first, then most recently edited. */
function sorted(list: Note[]): Note[] {
  return [...list].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
}

export function useNotes(): Note[] {
  const version = useSyncExternalStore(subscribeStore, getStoreVersion, () => 0);
  return useMemo(() => (version > 0 ? sorted(localNotes.get() as Note[]) : []), [version]);
}

/** First non-empty line = the title (Apple Notes style); the rest is the preview. */
export function splitNote(body: string): { title: string; preview: string } {
  const lines = body.split(/\r?\n/).map((l) => l.trim());
  const i = lines.findIndex((l) => l !== "");
  if (i < 0) return { title: "", preview: "" };
  return { title: lines[i].slice(0, 100), preview: lines.slice(i + 1).filter(Boolean).join(" ").slice(0, 140) };
}

export function createNote(body = ""): string | null {
  const user = localUser.get();
  if (!user) return null;
  const note: Note = { id: crypto.randomUUID(), user_id: user.id, body, pinned: false, color: null, created_at: nowIso(), updated_at: nowIso() };
  localNotes.set([...(localNotes.get() as Note[]), note]);
  return note.id;
}

/** Always builds on the persisted list, so a sync that just wrote remote notes is never overwritten by a stale copy. */
export function updateNote(id: string, patch: Partial<Pick<Note, "body" | "pinned" | "color">>): void {
  const list = localNotes.get() as Note[];
  if (!list.some((n) => n.id === id)) return;
  localNotes.set(list.map((n) => (n.id === id ? { ...n, ...patch, updated_at: nowIso() } : n)));
}

export function deleteNote(id: string): void {
  localNotes.set((localNotes.get() as Note[]).filter((n) => n.id !== id));
}
