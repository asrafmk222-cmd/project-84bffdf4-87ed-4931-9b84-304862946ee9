
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  BookOpen,
  Plus,
  Trash2,
  CheckCircle2,
  Target,
  RefreshCw,
} from "lucide-react";

type Subject = {
  id: string;
  name: string;
  examDate: string;
  totalLessons: number;
  completedLessons: number;
};

const STORAGE_KEY = "saboura-study-planner-v1";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const daysBetween = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
};

function priority(subject: Subject) {
  const remaining = Math.max(
    0,
    subject.totalLessons - subject.completedLessons
  );
  const days = Math.max(1, daysBetween(subject.examDate));

  if (remaining === 0) return 0;

  return (
    (remaining / days) * 3 +
    (1 / days) * 12
  );
}

export function StudyPlanner() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [dailyHours, setDailyHours] = useState(3);
  const [name, setName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [totalLessons, setTotalLessons] = useState(5);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data.subjects)) {
          setSubjects(data.subjects);
        }
        if (Number.isFinite(data.dailyHours)) {
          setDailyHours(data.dailyHours);
        }
      }
    } catch {
      console.error("تعذر استعادة الجدول الدراسي");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ subjects, dailyHours })
    );
  }, [subjects, dailyHours, loaded]);

  const addSubject = (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim() || !examDate || totalLessons < 1) return;
    if (daysBetween(examDate) < 0) return;

    const subject: Subject = {
      id: crypto.randomUUID(),
      name: name.trim(),
      examDate,
      totalLessons,
      completedLessons: 0,
    };

    setSubjects((current) => [...current, subject]);
    setName("");
    setExamDate("");
    setTotalLessons(5);
  };

  const completeLesson = (id: string) => {
    setSubjects((current) =>
      current.map((subject) =>
        subject.id === id
          ? {
              ...subject,
              completedLessons: Math.min(
                subject.totalLessons,
                subject.completedLessons + 1
              ),
            }
          : subject
      )
    );
  };

  const deleteSubject = (id: string) => {
    setSubjects((current) =>
      current.filter((subject) => subject.id !== id)
    );
  };

  const sortedSubjects = useMemo(
    () =>
      [...subjects].sort(
        (a, b) => priority(b) - priority(a)
      ),
    [subjects]
  );

  const activeSubjects = sortedSubjects.filter(
    (s) =>
      s.completedLessons < s.totalLessons &&
      daysBetween(s.examDate) >= 0
  );

  const completedSubjects = subjects.filter(
    (s) => s.completedLessons >= s.totalLessons
  );

  const plan = useMemo(() => {
    const result: {
      date: string;
      tasks: { id: string; name: string }[];
    }[] = [];

    const remaining = subjects.map((s) => ({
      ...s,
      left: Math.max(0, s.totalLessons - s.completedLessons),
    }));

    for (let day = 0; day < 7; day++) {
      const date = new Date();
      date.setDate(date.getDate() + day);

      const dateKey =
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

      const tasks: { id: string; name: string }[] = [];
      const capacity = dailyHours * 60 / 45;
      let slots = Math.floor(capacity);

      while (slots > 0) {
        const available = remaining
          .filter(
            (s) =>
              s.left > 0 &&
              s.examDate >= dateKey
          )
          .sort((a, b) => {
            const scoreA =
              (a.left / Math.max(1, daysBetween(a.examDate) - day + 1)) * 3 +
              12 / Math.max(1, daysBetween(a.examDate) - day + 1);

            const scoreB =
              (b.left / Math.max(1, daysBetween(b.examDate) - day + 1)) * 3 +
              12 / Math.max(1, daysBetween(b.examDate) - day + 1);

            return scoreB - scoreA;
          });

        if (!available.length) break;

        const chosen = available[0];
        const subject = remaining.find((s) => s.id === chosen.id);

        if (!subject) break;

        subject.left -= 1;
        slots -= 1;

        tasks.push({
          id: subject.id,
          name: subject.name,
        });
      }

      result.push({ date: dateKey, tasks });
    }

    return result;
  }, [subjects, dailyHours]);

  const overallProgress = subjects.length
    ? Math.round(
        (subjects.reduce((sum, s) => sum + s.completedLessons, 0) /
          Math.max(
            1,
            subjects.reduce((sum, s) => sum + s.totalLessons, 0)
          )) *
          100
      )
    : 0;

  if (!loaded) return null;

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-6 pb-10"
    >
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-primary">
          <CalendarDays className="size-6" />
          <span className="text-sm font-semibold">
            إدارة وقتك ومذاكرتك
          </span>
        </div>

        <h1 className="text-2xl font-bold text-foreground">
          خطتك الدراسية
        </h1>

        <p className="text-sm leading-7 text-muted-foreground">
          أضيفي موادك ومواعيد اختباراتك، وسنرتب أولوياتك
          وننشئ لك جدولاً يتحدث مع إنجازك.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card p-4">
          <BookOpen className="mb-3 size-5 text-primary" />
          <p className="text-2xl font-bold">{subjects.length}</p>
          <p className="text-xs text-muted-foreground">إجمالي المواد</p>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <Target className="mb-3 size-5 text-primary" />
          <p className="text-2xl font-bold">{activeSubjects.length}</p>
          <p className="text-xs text-muted-foreground">مواد قيد المذاكرة</p>
        </div>

        <div className="col-span-2 rounded-2xl border bg-card p-4 sm:col-span-1">
          <CheckCircle2 className="mb-3 size-5 text-primary" />
          <p className="text-2xl font-bold">{overallProgress}%</p>
          <p className="text-xs text-muted-foreground">إنجازك الكلي</p>
        </div>
      </div>

      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 font-bold">
          <Plus className="size-5 text-primary" />
          إضافة مادة جديدة
        </h2>

        <form onSubmit={addSubject} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              اسم المادة
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً: الرياضيات"
              className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                موعد الامتحان
              </label>
              <input
                type="date"
                min={today()}
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border bg-background px-3 py-3 text-sm"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                إجمالي الدروس
              </label>
              <input
                type="number"
                min={1}
                max={300}
                value={totalLessons}
                onChange={(e) =>
                  setTotalLessons(Number(e.target.value))
                }
                className="w-full rounded-xl border bg-background px-3 py-3 text-sm"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
          >
            <Plus className="size-4" />
            إضافة المادة
          </button>
        </form>
      </section>

      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-bold">وقت المذاكرة اليومي</h2>
          <span className="text-sm font-bold text-primary">
            {dailyHours} ساعات
          </span>
        </div>

        <input
          type="range"
          min={1}
          max={12}
          value={dailyHours}
          onChange={(e) => setDailyHours(Number(e.target.value))}
          className="w-full accent-primary"
        />

        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>ساعة واحدة</span>
          <span>12 ساعة</span>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">أولويات المذاكرة</h2>
          <span className="text-xs text-muted-foreground">
            ترتيب تلقائي
          </span>
        </div>

        {sortedSubjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            لم تضيفي أي مادة بعد. ابدئي بإضافة موادك.
          </div>
        ) : (
          sortedSubjects.map((subject, index) => {
            const remaining =
              subject.totalLessons - subject.completedLessons;
            const days = daysBetween(subject.examDate);
            const progress = Math.round(
              (subject.completedLessons / subject.totalLessons) * 100
            );

            return (
              <div
                key={subject.id}
                className="rounded-2xl border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary font-bold text-primary">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold">{subject.name}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {days === 0
                          ? "الامتحان اليوم"
                          : days < 0
                            ? "انتهى موعد الامتحان"
                            : `الامتحان بعد ${days} يوم`}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteSubject(subject.id)}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label="حذف المادة"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <div className="mt-4 flex justify-between text-xs">
                  <span className="text-muted-foreground">
                    {subject.completedLessons} من {subject.totalLessons} درس
                  </span>
                  <span className="font-semibold">{progress}%</span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground">
                    {remaining > 0
                      ? `${remaining} درس متبقٍ`
                      : "اكتملت المادة"}
                  </span>

                  {remaining > 0 && days >= 0 ? (
                    <button
                      type="button"
                      onClick={() => completeLesson(subject.id)}
                      className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
                    >
                      أنجزت درساً
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold">
            <CalendarDays className="size-5 text-primary" />
            جدول الأيام السبعة القادمة
          </h2>

          <RefreshCw className="size-4 text-muted-foreground" />
        </div>

        {plan.map((day, index) => (
          <div
            key={day.date}
            className="rounded-2xl border bg-card p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-semibold">
                  {index === 0
                    ? "اليوم"
                    : index === 1
                      ? "غداً"
                      : new Date(
                          ...day.date.split("-").map(Number).map(
                            (v, i) => i === 1 ? v - 1 : v
                          )
                        ).toLocaleDateString("ar", {
                          weekday: "long",
                        })}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {day.date}
                </p>
              </div>

              <Clock3 className="size-4 text-muted-foreground" />
            </div>

            {day.tasks.length ? (
              <div className="space-y-2">
                {day.tasks.map((task, i) => (
                  <div
                    key={`${task.id}-${i}`}
                    className="flex items-center justify-between rounded-xl bg-secondary/60 px-3 py-3"
                  >
                    <span className="text-sm font-medium">
                      {task.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      45 دقيقة
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-secondary/40 p-3 text-center text-xs text-muted-foreground">
                لا توجد مهام مجدولة لهذا اليوم.
              </p>
            )}
          </div>
        ))}
      </section>

      {completedSubjects.length > 0 && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
          <CheckCircle2 className="mb-2 size-5" />
          أنهيتِ {completedSubjects.length} مادة. أحسنتِ!
        </div>
      )}
    </div>
  );
}
