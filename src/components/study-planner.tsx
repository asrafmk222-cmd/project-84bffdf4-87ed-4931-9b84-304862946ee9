import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  Plus,
  Trash2,
  CheckCircle2,
  Target,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

type Subject = {
  id: string;
  name: string;
  examDate: string;
  totalLessons: number;
  completedLessons: number;
};

type PlannerData = {
  subjects: Subject[];
  dailyHours: number;
};

type Task = {
  id: string;
  name: string;
  lessonNumber: number;
};

type DayPlan = {
  date: string;
  tasks: Task[];
};

const STORAGE_KEY = "study-planner-data";

function getToday() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function addDays(dateString: string, amount: number) {
  const date = new Date(dateString + "T12:00:00");
  date.setDate(date.getDate() + amount);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function daysBetween(dateString: string) {
  if (!dateString) return 9999;

  const today = new Date(getToday() + "T00:00:00");
  const target = new Date(dateString + "T00:00:00");

  return Math.ceil(
    (target.getTime() - today.getTime()) / 86400000
  );
}

function formatDay(dateString: string) {
  return new Date(dateString + "T12:00:00").toLocaleDateString(
    "ar",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
    }
  );
}

function priority(subject: Subject) {
  const remaining = Math.max(
    0,
    subject.totalLessons - subject.completedLessons
  );

  if (!remaining || !subject.examDate) return 0;

  const days = Math.max(1, daysBetween(subject.examDate));

  return remaining / days + 2 / days;
}

export function StudyPlanner() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [dailyHours, setDailyHours] = useState(3);
  const [name, setName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [totalLessons, setTotalLessons] = useState(5);
  const [loaded, setLoaded] = useState(false);
  const [showAddForm, setShowAddForm] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const data = JSON.parse(saved);

        if (Array.isArray(data)) {
          setSubjects(
            data
              .filter((item): item is string => typeof item === "string")
              .map((item) => ({
                id: crypto.randomUUID(),
                name: item,
                examDate: "",
                totalLessons: 0,
                completedLessons: 0,
              }))
          );
        } else {
          if (Array.isArray(data.subjects)) {
            setSubjects(data.subjects);
          }

          if (
            Number.isFinite(data.dailyHours) &&
            data.dailyHours >= 1 &&
            data.dailyHours <= 12
          ) {
            setDailyHours(data.dailyHours);
          }
        }
      }
    } catch (error) {
      console.error("تعذر تحميل الخطة:", error);
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    const data: PlannerData = {
      subjects,
      dailyHours,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [subjects, dailyHours, loaded]);

  function addSubject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !examDate || totalLessons < 1) return;
    if (daysBetween(examDate) < 0) return;

    const newSubject: Subject = {
      id: crypto.randomUUID(),
      name: name.trim(),
      examDate,
      totalLessons,
      completedLessons: 0,
    };

    setSubjects((current) => [...current, newSubject]);
    setName("");
    setExamDate("");
    setTotalLessons(5);
    setShowAddForm(false);
  }

  function updateSubject(id: string, changes: Partial<Subject>) {
    setSubjects((current) =>
      current.map((subject) =>
        subject.id === id
          ? { ...subject, ...changes }
          : subject
      )
    );
  }

  function completeLesson(id: string) {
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
  }

  function undoLesson(id: string) {
    setSubjects((current) =>
      current.map((subject) =>
        subject.id === id
          ? {
              ...subject,
              completedLessons: Math.max(
                0,
                subject.completedLessons - 1
              ),
            }
          : subject
      )
    );
  }

  function deleteSubject(id: string) {
    setSubjects((current) =>
      current.filter((subject) => subject.id !== id)
    );
  }

  const sortedSubjects = useMemo(
    () =>
      [...subjects].sort(
        (a, b) => priority(b) - priority(a)
      ),
    [subjects]
  );

  const totalLessons = subjects.reduce(
    (sum, subject) => sum + subject.totalLessons,
    0
  );

  const completedLessons = subjects.reduce(
    (sum, subject) => sum + subject.completedLessons,
    0
  );

  const remainingLessons = Math.max(
    0,
    totalLessons - completedLessons
  );

  const progress = totalLessons
    ? Math.round((completedLessons / totalLessons) * 100)
    : 0;

  const plan = useMemo<DayPlan[]>(() => {
    const result: DayPlan[] = [];

    const remaining = subjects.map((subject) => ({
      ...subject,
      left: Math.max(
        0,
        subject.totalLessons - subject.completedLessons
      ),
    }));

    const today = getToday();

    for (let day = 0; day < 7; day++) {
      const date = addDays(today, day);
      const tasks: Task[] = [];

      let slots = Math.floor((dailyHours * 60) / 45);

      while (slots > 0) {
        const available = remaining
          .filter(
            (subject) =>
              subject.left > 0 &&
              subject.examDate &&
              subject.examDate >= date
          )
          .sort((a, b) => {
            const daysA = Math.max(
              1,
              daysBetween(a.examDate) - day
            );

            const daysB = Math.max(
              1,
              daysBetween(b.examDate) - day
            );

            return (
              (b.left + 2) / daysB -
              (a.left + 2) / daysA
            );
          });

        if (!available.length) break;

        const chosen = remaining.find(
          (subject) => subject.id === available[0].id
        );

        if (!chosen) break;

        const lessonNumber =
          chosen.totalLessons - chosen.left + 1;

        tasks.push({
          id: chosen.id,
          name: chosen.name,
          lessonNumber,
        });

        chosen.left -= 1;
        slots -= 1;
      }

      result.push({ date, tasks });
    }

    return result;
  }, [subjects, dailyHours]);

  const scheduledCount = plan.reduce(
    (sum, day) => sum + day.tasks.length,
    0
  );

  const incompleteSubjects = subjects.filter(
    (subject) => !subject.examDate || subject.totalLessons < 1
  );

  if (!loaded) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center"
      >
        جارٍ تحميل خطتك الدراسية...
      </div>
    );
  }

  return (
    <main
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-5 px-3 pb-12 pt-5 sm:px-6"
    >
      {/* العنوان */}
      <header className="rounded-2xl bg-gradient-to-l from-teal-950 to-teal-700 p-5 text-white sm:p-7">
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-white/10">
            <CalendarDays className="size-6" />
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              خطتي الدراسية
            </h1>
            <p className="mt-1 text-sm text-teal-100">
              نظّمي موادك، واتبعي جدولك خطوة بخطوة.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 text-xs">
          <span className="rounded-lg bg-white/10 px-3 py-2">
            {subjects.length} مواد
          </span>
          <span className="rounded-lg bg-white/10 px-3 py-2">
            {remainingLessons} درس متبقٍ
          </span>
          <span className="rounded-lg bg-white/10 px-3 py-2">
            {progress}% إنجاز
          </span>
        </div>
      </header>

      {/* تقدم الخطة */}
      <section className="rounded-2xl border bg-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold">
            <Target className="size-5 text-primary" />
            تقدمك الدراسي
          </div>

          <span className="text-sm font-bold text-primary">
            {completedLessons} / {totalLessons}
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          أنجزت {completedLessons} درسًا، وبقي {remainingLessons} درسًا.
        </p>
      </section>

      {/* إضافة مادة */}
      <section className="overflow-hidden rounded-2xl border bg-card">
        <button
          type="button"
          onClick={() => setShowAddForm((value) => !value)}
          className="flex w-full items-center justify-between p-4 text-right"
        >
          <span className="flex items-center gap-2 font-bold">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Plus className="size-5" />
            </span>
            إضافة مادة جديدة
          </span>

          {showAddForm ? (
            <ChevronUp className="size-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="size-5 text-muted-foreground" />
          )}
        </button>

        {showAddForm && (
          <form
            onSubmit={addSubject}
            className="space-y-4 border-t p-4"
          >
            <div>
              <label className="mb-2 block text-sm font-medium">
                اسم المادة
              </label>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="مثلاً: الرياضيات"
                className="w-full rounded-xl border bg-background px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  موعد الاختبار
                </label>
                <input
                  type="date"
                  min={getToday()}
                  value={examDate}
                  onChange={(event) => setExamDate(event.target.value)}
                  className="w-full rounded-xl border bg-background px-3 py-3 text-sm"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  عدد الدروس
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={totalLessons}
                  onChange={(event) =>
                    setTotalLessons(Number(event.target.value))
                  }
                  className="w-full rounded-xl border bg-background px-3 py-3 text-sm"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
            >
              <Plus className="size-4" />
              حفظ المادة
            </button>
          </form>
        )}
      </section>

      {/* المواد */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">موادي الدراسية</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              تابعي إنجاز كل مادة وموعد اختبارها.
            </p>
          </div>
          <span className="text-xs text-muted-foreground">
            {subjects.length} مواد
          </span>
        </div>

        {subjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-7 text-center">
            <BookOpen className="mx-auto mb-2 size-8 text-muted-foreground" />
            <p className="font-semibold">لم تضيفي أي مادة بعد</p>
            <p className="mt-1 text-xs text-muted-foreground">
              ابدئي بإضافة أول مادة لبناء جدولك.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sortedSubjects.map((subject, index) => {
              const left = Math.max(
                0,
                subject.totalLessons - subject.completedLessons
              );

              const subjectProgress = subject.totalLessons
                ? Math.round(
                    (subject.completedLessons / subject.totalLessons) * 100
                  )
                : 0;

              const days = daysBetween(subject.examDate);
              const needsSetup =
                !subject.examDate || subject.totalLessons < 1;

              return (
                <article
                  key={subject.id}
                  className="rounded-2xl border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                        {index + 1}
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-bold">
                          {subject.name}
                        </h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {needsSetup
                            ? "أكملي بيانات المادة"
                            : days === 0
                              ? "الاختبار اليوم"
                              : days < 0
                                ? "انتهى موعد الاختبار"
                                : `الاختبار بعد ${days} يوم`}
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

                  {needsSetup ? (
                    <div className="mt-4 space-y-3">
                      <label className="block text-xs font-medium">
                        موعد الاختبار
                      </label>
                      <input
                        type="date"
                        min={getToday()}
                        value={subject.examDate}
                        onChange={(event) =>
                          updateSubject(subject.id, {
                            examDate: event.target.value,
                          })
                        }
                        className="w-full rounded-lg border bg-background p-2 text-sm"
                      />

                      <label className="block text-xs font-medium">
                        عدد الدروس
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={300}
                        value={subject.totalLessons || ""}
                        onChange={(event) =>
                          updateSubject(subject.id, {
                            totalLessons: Math.max(
                              0,
                              Number(event.target.value)
                            ),
                          })
                        }
                        placeholder="عدد الدروس"
                        className="w-full rounded-lg border bg-background p-2 text-sm"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="mt-4 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {subject.completedLessons} من {subject.totalLessons} درس
                        </span>
                        <span className="font-bold text-primary">
                          {subjectProgress}%
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${subjectProgress}%` }}
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          {left > 0 ? `${left} درس متبقٍ` : "اكتملت المادة"}
                        </span>

                        <div className="flex items-center gap-2">
                          {subject.completedLessons > 0 && (
                            <button
                              type="button"
                              onClick={() => undoLesson(subject.id)}
                              className="rounded-lg border px-3 py-2 text-xs"
                            >
                              تراجع
                            </button>
                          )}

                          {left > 0 && (
                            <button
                              type="button"
                              onClick={() => completeLesson(subject.id)}
                              className="flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
                            >
                              <CheckCircle2 className="size-4" />
                              أنجزت درسًا
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* الجدول الأسبوعي */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">الجدول الأسبوعي</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              خطة الأيام السبعة، تتحدث تلقائيًا مع إنجازك.
            </p>
          </div>

          <span className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
            <RefreshCw className="size-3" />
            {scheduledCount} درس مجدول
          </span>
        </div>

        {/* وقت المذاكرة */}
        <div className="rounded-2xl border bg-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Clock3 className="size-4 text-primary" />
              وقت المذاكرة اليومي
            </span>
            <strong className="text-primary">
              {dailyHours} ساعة
            </strong>
          </div>

          <input
            type="range"
            min={1}
            max={12}
            step={0.5}
            value={dailyHours}
            onChange={(event) =>
              setDailyHours(Number(event.target.value))
            }
            className="w-full accent-primary"
          />

          <div className="mt-1 flex justify-between text-xs text-muted-foreground">
            <span>ساعة</span>
            <span>12 ساعة</span>
          </div>

          <p className="mt-2 text-xs text-muted-foreground">
            كل درس في الجدول يحتاج إلى 45 دقيقة.
          </p>
        </div>

        {incompleteSubjects.length > 0 && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6 text-amber-700 dark:text-amber-300">
            أكملي موعد الاختبار وعدد الدروس للمواد القديمة حتى تدخل في الجدول.
          </p>
        )}

        {subjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            أضيفي مادة أولًا ليتم إنشاء جدولك الأسبوعي.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-card">
            <div className="grid grid-cols-[minmax(95px,0.8fr)_2fr_75px] gap-2 border-b bg-secondary/60 px-3 py-3 text-xs font-bold sm:grid-cols-[140px_1fr_100px]">
              <span>اليوم</span>
              <span>المهام الدراسية</span>
              <span className="text-center">الوقت</span>
            </div>

            {plan.map((day, index) => (
              <div
                key={day.date}
                className="grid grid-cols-[minmax(95px,0.8fr)_2fr_75px] gap-2 border-b px-3 py-3 last:border-b-0 sm:grid-cols-[140px_1fr_100px]"
              >
                <div>
                  <p className="text-sm font-bold">
                    {index === 0
                      ? "اليوم"
                      : index === 1
                        ? "غدًا"
                        : formatDay(day.date)}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {day.date}
                  </p>
                </div>

                <div className="min-w-0 space-y-2">
                  {day.tasks.length > 0 ? (
                    day.tasks.map((task, taskIndex) => (
                      <div
                        key={`${task.id}-${taskIndex}`}
                        className="rounded-lg bg-primary/5 px-2 py-2"
                      >
                        <p className="truncate text-xs font-semibold">
                          {task.name}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          الدرس رقم {task.lessonNumber}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="py-2 text-xs text-muted-foreground">
                      يوم خفيف أو راحة
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-center">
                  <span className="rounded-lg bg-secondary px-2 py-1 text-center text-xs font-semibold">
                    {day.tasks.length * 45} د
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="pb-3 text-center text-xs text-muted-foreground">
        تُحفظ خطتك تلقائيًا على هذا الجهاز.
      </p>
    </main>
  );
}
