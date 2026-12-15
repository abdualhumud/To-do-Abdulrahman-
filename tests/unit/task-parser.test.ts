import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatLocalDate,
  parseCategory,
  parseDueParam,
  parsePriority,
  parseTaskLine,
  parseTasksFromText,
  MAX_TASKS_PER_BATCH,
} from "../../src/lib/task-parser.ts";

// Monday, 16 Nov 2026 (local time)
const now = new Date(2026, 10, 16, 10, 0, 0);

const cases: [string, Record<string, string>][] = [
  ["Buy groceries tomorrow #personal !high", { title: "Buy groceries", due_date: "2026-11-17", category: "personal", priority: "high" }],
  ["اشتري حليب بكرة #صحة !مهم", { title: "اشتري حليب", due_date: "2026-11-17", category: "health", priority: "high" }],
  ["Call mom on Friday", { title: "Call mom", due_date: "2026-11-20" }],
  ["اجتماع يوم الخميس !عاجل", { title: "اجتماع", due_date: "2026-11-19", priority: "urgent" }],
  ["Submit report by monday", { title: "Submit report", due_date: "2026-11-23" }],
  ["Pay rent in 3 days", { title: "Pay rent", due_date: "2026-11-19" }],
  ["سداد الفاتورة بعد ٣ أيام", { title: "سداد الفاتورة", due_date: "2026-11-19" }],
  ["Dentist 2026-12-05 #health", { title: "Dentist", due_date: "2026-12-05", category: "health" }],
  ["- [ ] Write tests today", { title: "Write tests", due_date: "2026-11-16" }],
  ["• اتصل بالمدير غدا", { title: "اتصل بالمدير", due_date: "2026-11-17" }],
  ["1) Read book next week", { title: "Read book", due_date: "2026-11-23" }],
  ["tomorrow", { title: "tomorrow" }],
  ["Fix bug #123", { title: "Fix bug #123" }],
  ["Meeting at 5pm tomorrow", { title: "Meeting", due_date: "2026-11-17", time: "17:00" }],
  ["Saturday night party", { title: "night party", due_date: "2026-11-21" }],
  ["Visit the dayton office", { title: "Visit the dayton office" }],
  ["بعد غد موعد الطبيب", { title: "موعد الطبيب", due_date: "2026-11-18" }],
  ["Not a date: 2026-02-31", { title: "Not a date: 2026-02-31" }],
  // time of day
  ["Call mom at 5pm tomorrow", { title: "Call mom", due_date: "2026-11-17", time: "17:00" }],
  ["اتصل بأمي غدا الساعة 5 مساء", { title: "اتصل بأمي", due_date: "2026-11-17", time: "17:00" }],
  ["Gym at 6", { title: "Gym", time: "18:00" }],
  ["Breakfast at 8", { title: "Breakfast", time: "08:00" }],
  ["Lunch at 12", { title: "Lunch", time: "12:00" }],
  ["Meeting 14:00", { title: "Meeting", time: "14:00" }],
  ["Flight at 9:30 pm", { title: "Flight", time: "21:30" }],
  ["Wake up at 6 am", { title: "Wake up", time: "06:00" }],
  ["الاجتماع الساعة 10 صباحا", { title: "الاجتماع", time: "10:00" }],
  ["العشاء الساعة 9 ليلا", { title: "العشاء", time: "21:00" }],
  ["Version 2.5 release", { title: "Version 2.5 release" }],
  ["Buy 3 apples", { title: "Buy 3 apples" }],
  // repetition
  ["Standup every day at 9:30", { title: "Standup", time: "09:30", repeat: "daily" }],
  ["Take pills كل يوم الساعة 8 صباحا", { title: "Take pills", time: "08:00", repeat: "daily" }],
  ["Team sync every monday at 10am", { title: "Team sync", due_date: "2026-11-23", time: "10:00", repeat: "weekly" }],
  ["اجتماع كل يوم خميس الساعة 4 عصرا", { title: "اجتماع", due_date: "2026-11-19", time: "16:00", repeat: "weekly" }],
  ["Report weekly", { title: "Report", repeat: "weekly" }],
  ["تقرير أسبوعيا", { title: "تقرير", repeat: "weekly" }],
  ["Rent monthly", { title: "Rent", repeat: "monthly" }],
  ["Stretch weekdays at 11am", { title: "Stretch", time: "11:00", repeat: "mon-fri" }],
  ["مراجعة أيام العمل الساعة 8 صباحا", { title: "مراجعة", time: "08:00", repeat: "sun-thu" }],
];

for (const [input, expected] of cases) {
  test(`parses ${JSON.stringify(input)}`, () => {
    assert.deepStrictEqual(parseTaskLine(input, now), expected);
  });
}

test("empty and already-checked lines are skipped", () => {
  assert.equal(parseTaskLine("   ", now), null);
  assert.equal(parseTaskLine("☑ done thing", now), null);
  assert.equal(parseTaskLine("[x] done", now), null);
  assert.equal(parseTaskLine("✅ done", now), null);
});

test("multi-line text becomes one task per line", () => {
  const titles = parseTasksFromText("Milk\n\n- [ ] Eggs tomorrow\n✅ done\n3. Bread", now).map((t) => t.title);
  assert.deepEqual(titles, ["Milk", "Eggs", "Bread"]);
});

test("a batch is capped", () => {
  const text = Array.from({ length: MAX_TASKS_PER_BATCH + 20 }, (_, i) => `task ${i}`).join("\n");
  assert.equal(parseTasksFromText(text, now).length, MAX_TASKS_PER_BATCH);
});

test("titles are capped at 500 characters", () => {
  assert.equal(parseTaskLine("x".repeat(2000), now)?.title.length, 500);
});

test("link parameters: due, priority and category accept words in both languages", () => {
  assert.equal(parseDueParam("tomorrow", now), "2026-11-17");
  assert.equal(parseDueParam("2026-12-31", now), "2026-12-31");
  assert.equal(parseDueParam("garbage", now), undefined);
  assert.equal(parsePriority("URGENT"), "urgent");
  assert.equal(parsePriority("عاجل"), "urgent");
  assert.equal(parseCategory("عمل"), "work");
  assert.equal(parseCategory("nope"), undefined);
});

test("dates are local calendar days, never UTC", () => {
  // 00:30 local: the UTC date can differ (e.g. UTC+3) but the local day must win.
  assert.equal(formatLocalDate(new Date(2026, 10, 17, 0, 30)), "2026-11-17");
  assert.equal(formatLocalDate(new Date(2026, 10, 17, 23, 59)), "2026-11-17");
});

test("the Clearance (فسح) category is understood in English and Arabic", () => {
  for (const word of ["clearance", "Faseh", "faseh", "فسح", "فسحة", "تخليص"]) assert.equal(parseCategory(word), "clearance", word);
  assert.equal(parseTaskLine("Renew permit #clearance")?.category, "clearance");
  assert.equal(parseTaskLine("تخليص الشحنة #فسح")?.category, "clearance");
});

test("Arabic priority labels as the app shows them (feminine forms) are understood", () => {
  assert.equal(parseTaskLine("تقرير !عالية")?.priority, "high");
  assert.equal(parseTaskLine("تقرير !عاجلة")?.priority, "urgent");
  assert.equal(parseTaskLine("تقرير !منخفضة")?.priority, "low");
});
