"use client";

import { useMemo, useState } from "react";
import { Bell, CalendarDays, Check, ChevronLeft, ChevronRight, Plus, Square, CheckSquare } from "lucide-react";
import { useTaskStore } from "@/store/useTaskStore";
import { TaskModal } from "@/components/tasks/TaskModal";
import { dateLocale, fmtDate, useLang, useT } from "@/lib/i18n";
import { cn, formatLocalDate, todayLocal } from "@/lib/utils";
import type { Task } from "@/types";

const PRIORITY_DOT: Record<string, string> = { urgent: "#ef4444", high: "#f59e0b", medium: "#6366f1", low: "#22c55e" };
const CATEGORY_EMOJI: Record<string, string> = {
  work: "💼", personal: "👤", health: "💪", learning: "📚", finance: "💰", social: "🤝", clearance: "🛂", other: "📌",
};
const MAX_DOTS = 3;

/** The calendar day a task belongs to: its due date, else the day of its reminder. */
function dayOf(task: Task): string | null {
  if (task.due_date) return task.due_date;
  return task.reminder_at ? formatLocalDate(new Date(task.reminder_at)) : null;
}

export default function CalendarPage() {
  const t = useT();
  const lang = useLang();
  const count = (n: number) => (n === 1 ? t("1 task") : t("{n} tasks", { n }));
  const tasks = useTaskStore((s) => s.tasks);
  const toggleTask = useTaskStore((s) => s.toggleTask);
  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [selected, setSelected] = useState(todayLocal);
  const [modal, setModal] = useState<{ task: Task | null } | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      const d = dayOf(task);
      if (d) map.set(d, [...(map.get(d) ?? []), task]);
    }
    return map;
  }, [tasks]);

  // 6 weeks starting on Sunday (the Saudi week starts on Sunday)
  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { date: d, key: formatLocalDate(d), inMonth: d.getMonth() === cursor.getMonth() };
    });
  }, [cursor]);

  const weekdays = useMemo(() => {
    const sunday = new Date(2023, 0, 1); // a Sunday
    return Array.from({ length: 7 }, (_, i) => fmtDate(new Date(sunday.getFullYear(), 0, 1 + i), { weekday: "short" }, lang));
  }, [lang]);

  const today = todayLocal();
  const dayTasks = (byDay.get(selected) ?? []).slice().sort((a, b) => (a.reminder_at ?? "~").localeCompare(b.reminder_at ?? "~") || Number(a.status === "completed") - Number(b.status === "completed"));
  const selectedDate = new Date(`${selected}T00:00:00`);
  const monthTitle = fmtDate(cursor, { month: "long", year: "numeric" }, lang);
  const move = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;

  function goToday() {
    const n = new Date();
    setCursor(new Date(n.getFullYear(), n.getMonth(), 1));
    setSelected(todayLocal());
  }

  function timeOf(task: Task): string | null {
    return task.reminder_at ? new Date(task.reminder_at).toLocaleTimeString(dateLocale(lang), { hour: "2-digit", minute: "2-digit" }) : null;
  }

  return (
    <div className="max-w-5xl mx-auto grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] pb-4">
      <section className="card p-3 md:p-4" aria-label={t("Calendar")}>
        <div className="flex items-center gap-1 mb-3">
          <h1 className="flex-1 min-w-0 text-lg md:text-xl font-bold text-base-fg flex items-center gap-2 truncate">
            <CalendarDays className="w-5 h-5 text-primary flex-shrink-0" /> <span className="truncate">{monthTitle}</span>
          </h1>
          <button onClick={goToday} className="btn-secondary h-11 md:h-9 px-3 text-sm">{t("Today")}</button>
          <button onClick={() => move(-1)} className="w-11 h-11 md:w-9 md:h-9 rounded-xl flex items-center justify-center text-secondary-fg hover:bg-secondary" aria-label={t("Previous month")}>
            <Prev className="w-5 h-5" />
          </button>
          <button onClick={() => move(1)} className="w-11 h-11 md:w-9 md:h-9 rounded-xl flex items-center justify-center text-secondary-fg hover:bg-secondary" aria-label={t("Next month")}>
            <Next className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 text-center text-[11px] md:text-xs font-semibold text-muted-fg mb-1" aria-hidden>
          {weekdays.map((w, i) => (
            <div key={i} className="py-1">{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1" role="grid">
          {cells.map(({ date, key, inMonth }) => {
            const list = byDay.get(key) ?? [];
            const open = list.filter((x) => x.status !== "completed" && x.status !== "cancelled");
            const overdue = key < today && open.length > 0;
            const isSel = key === selected;
            return (
              <button
                key={key}
                role="gridcell"
                onClick={() => {
                  setSelected(key);
                  if (!inMonth) setCursor(new Date(date.getFullYear(), date.getMonth(), 1));
                }}
                aria-label={`${fmtDate(date, { weekday: "long", day: "numeric", month: "long" }, lang)}${list.length ? ` — ${count(list.length)}` : ""}`}
                aria-selected={isSel}
                className={cn(
                  "relative aspect-square md:aspect-[4/3] min-h-[46px] rounded-xl flex flex-col items-center justify-start pt-1.5 gap-1 transition-colors border",
                  isSel ? "border-primary bg-accent" : "border-transparent hover:bg-secondary",
                  !inMonth && "opacity-40",
                )}
              >
                <span className={cn("w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium tabular-nums", key === today ? "bg-primary text-primary-fg" : "text-base-fg")}>
                  {date.getDate()}
                </span>
                {list.length > 0 && (
                  <span className="flex items-center gap-0.5" aria-hidden>
                    {list.slice(0, MAX_DOTS).map((x) => (
                      <span key={x.id} className={cn("w-1.5 h-1.5 rounded-full", x.status === "completed" && "opacity-40")} style={{ background: PRIORITY_DOT[x.priority] ?? "#6366f1" }} />
                    ))}
                    {list.length > MAX_DOTS && <span className="text-[9px] leading-none text-muted-fg ms-0.5">+{list.length - MAX_DOTS}</span>}
                  </span>
                )}
                {overdue && <span className="absolute top-1 end-1 w-1.5 h-1.5 rounded-full bg-danger" aria-hidden />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-4 lg:sticky lg:top-0 lg:self-start" aria-label={t("Tasks of the selected day")}>
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-base-fg break-words">{fmtDate(selectedDate, { weekday: "long", day: "numeric", month: "long" }, lang)}</h2>
            <p className="text-xs text-muted-fg">{dayTasks.length === 0 ? t("No tasks") : count(dayTasks.length)}</p>
          </div>
          <button onClick={() => setModal({ task: null })} className="btn-primary h-11 md:h-9 px-3.5" aria-label={t("New Task")}>
            <Plus className="w-4 h-4" /> <span className="hidden sm:inline">{t("New Task")}</span>
          </button>
        </div>

        <ul className="space-y-2">
          {dayTasks.map((task) => {
            const done = task.status === "completed";
            const time = timeOf(task);
            return (
              <li key={task.id} className="flex items-center gap-2 rounded-xl border border-base p-2 min-h-[52px]" style={{ borderInlineStartWidth: 4, borderInlineStartColor: PRIORITY_DOT[task.priority] }}>
                <button onClick={() => toggleTask(task.id)} className={cn("w-10 h-10 flex-shrink-0 flex items-center justify-center", done ? "text-success" : "text-muted-fg")} aria-label={done ? t("Mark as not done") : t("Mark as done")}>
                  {done ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6" />}
                </button>
                <button onClick={() => setModal({ task })} className="flex-1 min-w-0 text-start">
                  <p className={cn("text-sm font-medium truncate", done ? "line-through text-muted-fg" : "text-base-fg")} dir="auto">
                    {CATEGORY_EMOJI[task.category] ?? "📌"} {task.title}
                  </p>
                  {time && (
                    <p className="text-xs text-muted-fg flex items-center gap-1"><Bell className="w-3 h-3" /> {time}</p>
                  )}
                </button>
                {done && <Check className="w-4 h-4 text-success flex-shrink-0" aria-hidden />}
              </li>
            );
          })}
        </ul>
        {dayTasks.length === 0 && <p className="text-sm text-secondary-fg py-6 text-center">{t("Nothing planned for this day. Tap New Task to add one.")}</p>}
      </section>

      {modal && <TaskModal task={modal.task} defaultDueDate={selected} onClose={() => setModal(null)} />}
    </div>
  );
}
