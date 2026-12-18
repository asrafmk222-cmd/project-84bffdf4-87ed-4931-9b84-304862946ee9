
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
  AlertCircle,
  Sparkles,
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

function formatDate(dateString: string) {
  return new Date(dateString + "T12:00:00").toLocaleDateString(
    "ar",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
    }
  );
}

function getPriority(subject: Subject) {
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

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const data = JSON.parse(saved);

        // استعادة النسخة القديمة التي كانت تحفظ أسماء المواد فقط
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
      console.error("تعذر تحميل الخطة الدراسية:", error);
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    try {
      const data: PlannerData = {
        subjects,
        dailyHours,
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("تعذر حفظ الخطة الدراسية:", error);
    }
  }, [subjects, dailyHours, loaded]);

  function addSubject(event: React.FormEvent) {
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
        (a, b) => getPriority(b) - getPriority(a)
      ),
    [subjects]
  );

  const totalLessonsCount = subjects.reduce(
    (sum, subject) => sum + subject.totalLessons,
    0
  );

  const completedLessonsCount = subjects.reduce(
    (sum, subject) => sum + subject.completedLessons,
    0
  );

  const remainingLessons = Math.max(
    0,
    totalLessonsCount - completedLessonsCount
  );

  const overallProgress = totalLessonsCount
    ? Math.round(
        (completedLessonsCount / totalLessonsCount) * 100
      )
    : 0;

  const activeSubjects = subjects.filter(
    (subject) =>
      subject.totalLessons > 0 &&
      subject.completedLessons < subject.totalLessons
  );

  const completedSubjects = subjects.filter(
    (subject) =>
      subject.totalLessons > 0 &&
      subject.completedLessons >= subject.totalLessons
  );

  const incompleteSubjects = subjects.filter(
    (subject) => !subject.examDate || subject.totalLessons < 1
  );

  const plan = useMemo(() => {
    const result: {
      date: string;
      tasks: { id: string; name: string; lessonNumber: number }[];
    }[] = [];

    const remaining = subjects.map((subject) => ({
      ...subject,
      left: Math.max(
        0,
        subject.totalLessons - subject.completedLessons
      ),
    }));

    for (let day = 0; day < 7; day++) {
      const dateKey = addDays(getToday(), day);
      const tasks: {
        id: string;
        name: string;
        lessonNumber: number;
      }[] = [];

      let slots = Math.floor((dailyHours * 60) / 45);

      while (slots > 0) {
        const available = remaining
          .filter(
            (subject) =>
              subject.left > 0 &&
              subject.examDate &&
              subject.examDate >= dateKey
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
              (b.left / daysB + 2 / daysB) -
              (a.left / daysA + 2 / daysA)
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

      result.push({
        date: dateKey,
        tasks,
      });
    }

    return result;
  }, [subjects, dailyHours]);

  const scheduledCount = plan.reduce(
    (sum, day) => sum + day.tasks.length,
    0
  );

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center" dir="rtl">
        <p className="text-sm text-muted-foreground">
          جارٍ تحميل خطتك الدراسية...
        </p>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-12 pt-6 sm:px-6"
    >
      {/* رأس الصفحة */}
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900 via-teal-800 to-cyan-900 p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -left-10 -top-10 size-40 rounded-full bg-white/5" />
        <div className="absolute -bottom-16 right-1/3 size-48 rounded-full bg-cyan-300/10" />

        <div className="relative">
          <div className="mb-4 flex items-center gap-2 text-sm text-teal-100">
            <Sparkles className="size-5" />
            مساعدك لتنظيم المذاكرة
          </div>

          <h1 className="text-3xl font-bold sm:text-4xl">
            خطتي الدراسية
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-teal-100">
            رتّبي موادك، تابعي إنجازك، واتركي لنا مهمة تنظيم
            وقتك وتوزيع دروسك على الأيام القادمة.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs">
            <CheckCircle2 className="size-4" />
            خطتك تُحفظ تلقائيًا
          </div>
        </div>
      </header>

      {/* الإحصائيات */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border bg-card p-4">
          <BookOpen className="mb-3 size-5 text-primary" />
          <p className="text-2xl font-bold">{subjects.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            المواد
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <Target className="mb-3 size-5 text-primary" />
          <p className="text-2xl font-bold">{remainingLessons}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            الدروس المتبقية
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <CheckCircle2 className="mb-3 size-5 text-primary" />
          <p className="text-2xl font-bold">{overallProgress}%</p>
          <p className="mt-1 text-xs text-muted-foreground">
            نسبة الإنجاز
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <CalendarDays className="mb-3 size-5 text-primary" />
          <p className="text-2xl font-bold">{scheduledCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            درس في جدول الأسبوع
          </p>
        </div>
      </section>

      {/* نسبة الإنجاز */}
      <section className="rounded-2xl border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">تقدمك الدراسي</h2>
          <span className="font-bold text-primary">
            {completedLessonsCount} / {totalLessonsCount}
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${overallProgress}%` }}
          />
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          {overallProgress === 100 && totalLessonsCount > 0
            ? "أكملت جميع الدروس المسجلة. إنجاز رائع!"
            : `أنجزت ${completedLessonsCount} درسًا، وتبقى ${remainingLessons} درسًا.`}
        </p>
      </section>

      {/* إضافة مادة */}
      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Plus className="size-5" />
          </div>

          <div>
            <h2 className="font-bold">أضيفي مادة جديدة</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              أدخلي بيانات المادة حتى نتمكن من تخطيطها.
            </p>
          </div>
        </div>

        <form onSubmit={addSubject} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              اسم المادة
            </label>

            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="مثلاً: الرياضيات"
              className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="size-4" />
            إضافة المادة إلى خطتي
          </button>
        </form>
      </section>

      {/* الوقت اليومي */}
      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Clock3 className="size-5" />
            </div>

            <div>
              <h2 className="font-bold">وقتي اليومي للمذاكرة</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                حددي الوقت الذي تستطيعين تخصيصه يوميًا.
              </p>
            </div>
          </div>

          <span className="whitespace-nowrap text-lg font-bold text-primary">
            {dailyHours} ساعات
          </span>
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

        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>ساعة واحدة</span>
          <span>12 ساعة</span>
        </div>

        <p className="mt-3 rounded-xl bg-secondary/60 p-3 text-xs leading-6 text-muted-foreground">
          نعتمد في الجدول على جلسات مدتها 45 دقيقة، ثم نعيد توزيع
          الدروس وفق الوقت الذي اخترته.
        </p>
      </section>

      {/* المواد والأولويات */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">موادي وأولوياتي</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              المواد الأقرب اختبارًا والأكثر احتياجًا تتقدم في الترتيب.
            </p>
          </div>

          <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
            ترتيب تلقائي
          </span>
        </div>

        {subjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center">
            <BookOpen className="mx-auto mb-3 size-9 text-muted-foreground" />
            <p className="font-semibold">لم تضيفي موادك بعد</p>
            <p className="mt-2 text-sm text-muted-foreground">
              ابدئي بإضافة أول مادة لإنشاء خطتك.
            </p>
          </div>
        ) : (
          sortedSubjects.map((subject, index) => {
            const remaining = Math.max(
              0,
              subject.totalLessons - subject.completedLessons
            );

            const progress = subject.totalLessons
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
                className="rounded-2xl border bg-card p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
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
                          ? "أكملي بيانات هذه المادة"
                          : days === 0
                            ? "اختبار اليوم"
                            : days < 0
                              ? "انتهى موعد الاختبار"
                              : `الاختبار بعد ${days} يوم`}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteSubject(subject.id)}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label="حذف المادة"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                {needsSetup ? (
                  <div className="mt-4 space-y-3 rounded-xl bg-secondary/50 p-3">
                    <p className="text-xs leading-6 text-muted-foreground">
                      هذه المادة أُضيفت قبل تطوير المخطط. أدخلي موعد
                      اختبارها وعدد دروسها حتى تدخل في الجدول.
                    </p>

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
                      className="w-full rounded-lg border bg-background p-3 text-sm"
                    />

                    <label className="block text-xs font-medium">
                      عدد الدروس
                    </label>

                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={subject.totalLessons || ""}
                      placeholder="مثلاً: 12"
                      onChange={(event) =>
                        updateSubject(subject.id, {
                          totalLessons: Math.max(
                            0,
                            Number(event.target.value)
                          ),
                        })
                      }
                      className="w-full rounded-lg border bg-background p-3 text-sm"
                    />
                  </div>
                ) : (
                  <>
                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {subject.completedLessons} من {subject.totalLessons} درس
                      </span>

                      <span className="font-bold text-primary">
                        {progress}%
                      </span>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-muted-foreground">
                        {remaining > 0
                          ? `${remaining} درس متبقٍ`
                          : "اكتملت المادة"}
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

                        {remaining > 0 && (
                          <button
                            type="button"
                            onClick={() => completeLesson(subject.id)}
                            className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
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
          })
        )}
      </section>

      {/* الجدول الأسبوعي */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <CalendarDays className="size-5 text-primary" />
              جدولي للأيام السبعة
            </h2>

            <p className="mt-1 text-xs text-muted-foreground">
              يتغير تلقائيًا مع تقدمك في المذاكرة.
            </p>
          </div>

          <RefreshCw className="size-5 text-primary" />
        </div>

        {incompleteSubjects.length > 0 && (
          <div className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6 text-amber-700 dark:text-amber-300">
            <AlertCircle className="mt-1 size-4 shrink-0" />
            أكملي موعد الاختبار وعدد الدروس للمواد غير المكتملة
            حتى تظهر في الجدول.
          </div>
        )}

        {activeSubjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-7 text-center text-sm text-muted-foreground">
            أضيفي مادة ببياناتها لإنشاء جدولك الأسبوعي.
          </div>
        ) : (
          <>
            {plan.map((day, index) => (
              <article
                key={day.date}
                className="rounded-2xl border bg-card p-4 sm:p-5"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold">
                      {index === 0
                        ? "اليوم"
                        : index === 1
                          ? "غدًا"
                          : formatDate(day.date)}
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {day.date}
                    </p>
                  </div>

                  <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                    {day.tasks.length} دروس
                  </span>
                </div>

                {day.tasks.length > 0 ? (
                  <div className="space-y-2">
                    {day.tasks.map((task, taskIndex) => (
                      <div
                        key={`${task.id}-${taskIndex}`}
                        className="flex items-center justify-between gap-3 rounded-xl bg-secondary/50 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-bold text-primary">
                            {taskIndex + 1}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {task.name}
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              الدرس رقم {task.lessonNumber}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 text-xs text-muted-foreground">
                          45 دقيقة
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-secondary/40 p-4 text-center text-xs text-muted-foreground">
                    لا توجد دروس مجدولة لهذا اليوم.
                  </p>
                )}
              </article>
            ))}
          </>
        )}
      </section>

      {/* المواد المكتملة */}
      {completedSubjects.length > 0 && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <div className="flex items-center gap-2 font-bold text-primary">
            <CheckCircle2 className="size-5" />
            مواد مكتملة
          </div>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            أتممتِ جميع دروس {completedSubjects.length} مادة.
            استمري على هذا التقدم.
          </p>
        </div>
      )}
    </div>
  );
}
