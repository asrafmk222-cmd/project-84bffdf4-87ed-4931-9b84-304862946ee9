
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BookOpen, Clock3, Plus, Trash2,
  CheckCircle2, Target, RefreshCw, ChevronDown,
  ChevronUp, NotebookPen
} from "lucide-react";

type Subject = {
  id: string;
  name: string;
  examDate: string;
  totalLessons: number;
  completedLessons: number;
};

type DayTask = {
  id: string;
  name: string;
  lessonNumber?: number;
  type: "lesson" | "review" | "exam";
};

type DayPlan = {
  date: string;
  tasks: DayTask[];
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
  return Math.ceil((target.getTime() - today.getTime()) / 86400000);
}

function formatDay(dateString: string) {
  return new Date(dateString + "T12:00:00").toLocaleDateString("ar", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function priority(subject: Subject) {
  const remaining = Math.max(0, subject.totalLessons - subject.completedLessons);
  if (!remaining || !subject.examDate) return 0;
  return remaining / Math.max(1, daysBetween(subject.examDate)) +
    2 / Math.max(1, daysBetween(subject.examDate));
}

function makePlan(subjects: Subject[], dailyHours: number): DayPlan[] {
  const today = getToday();

  const validSubjects = subjects.filter(
    s => s.examDate && daysBetween(s.examDate) >= 0 && s.totalLessons > 0
  );

  if (!validSubjects.length) return [];

  const latestDate = validSubjects.reduce(
    (latest, s) => s.examDate > latest ? s.examDate : latest,
    today
  );

  const totalDays = Math.min(400, Math.max(1, daysBetween(latestDate) + 1));

  const result: DayPlan[] = Array.from({ length: totalDays }, (_, i) => ({
    date: addDays(today, i),
    tasks: [],
  }));

  const capacity = Math.max(1, Math.floor((dailyHours * 60) / 45));

  const queues = validSubjects.map(subject => {
    const remaining = Math.max(0, subject.totalLessons - subject.completedLessons);
    const daysLeft = Math.max(1, daysBetween(subject.examDate));
    const learningDays = Math.max(1, daysLeft - 2);

    return {
      subject,
      remaining,
      learningDays,
      nextLesson: subject.completedLessons + 1,
      reviewsAdded: false,
    };
  });

  // توزيع الدروس الجديدة على الأيام المتاحة قبل فترة المراجعة.
  for (let dayIndex = 0; dayIndex < result.length; dayIndex++) {
    const day = result[dayIndex];
    let slots = capacity;

    const available = queues
      .filter(q =>
        q.remaining > 0 &&
        day.date < q.subject.examDate &&
        daysBetween(q.subject.examDate) - dayIndex >= 2
      )
      .sort((a, b) => priority(b.subject) - priority(a.subject));

    while (slots > 0 && available.length > 0) {
      const candidate = available.find(q => {
        const daysToExam = daysBetween(q.subject.examDate);
        return dayIndex <= Math.max(0, daysToExam - 3);
      });

      if (!candidate) break;

      day.tasks.push({
        id: candidate.subject.id,
        name: candidate.subject.name,
        lessonNumber: candidate.nextLesson,
        type: "lesson",
      });

      candidate.nextLesson++;
      candidate.remaining--;
      slots--;

      if (candidate.remaining === 0) {
        const index = available.indexOf(candidate);
        if (index >= 0) available.splice(index, 1);
      }
    }
  }

  // المراجعة الشاملة قبل الاختبار، دون إضافة مهام في يوم الاختبار.
  for (const q of queues) {
    const examIndex = daysBetween(q.subject.examDate);

    if (examIndex >= 2) {
      const firstReview = result[examIndex - 2];
      const secondReview = result[examIndex - 1];

      if (firstReview) {
        firstReview.tasks.push({
          id: q.subject.id + "-review-1",
          name: q.subject.name,
          type: "review",
        });
      }

      if (secondReview) {
        secondReview.tasks.push({
          id: q.subject.id + "-review-2",
          name: q.subject.name,
          type: "review",
        });
      }
    } else if (examIndex === 1 && result[0]) {
      result[0].tasks.push({
        id: q.subject.id + "-review",
        name: q.subject.name,
        type: "review",
      });
    }

    const examDay = result[examIndex];

    if (examDay) {
      examDay.tasks.push({
        id: q.subject.id + "-exam",
        name: q.subject.name,
        type: "exam",
      });
    }
  }

  return result;
}

export function StudyPlanner() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [dailyHours, setDailyHours] = useState(3);
  const [name, setName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [newSubjectLessons, setNewSubjectLessons] = useState(5);
  const [loaded, setLoaded] = useState(false);
  const [showAddForm, setShowAddForm] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const data = JSON.parse(saved);

        if (Array.isArray(data)) {
          setSubjects(
            data.filter((item): item is string => typeof item === "string")
              .map(item => ({
                id: crypto.randomUUID(),
                name: item,
                examDate: "",
                totalLessons: 0,
                completedLessons: 0,
              }))
          );
        } else {
          if (Array.isArray(data.subjects)) setSubjects(data.subjects);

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
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ subjects, dailyHours }));
  }, [subjects, dailyHours, loaded]);

  function addSubject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !examDate || newSubjectLessons < 1) return;
    if (daysBetween(examDate) < 0) return;

    setSubjects(current => [
      ...current,
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        examDate,
        totalLessons: newSubjectLessons,
        completedLessons: 0,
      },
    ]);

    setName("");
    setExamDate("");
    setNewSubjectLessons(5);
    setShowAddForm(false);
  }

  function updateSubject(id: string, changes: Partial<Subject>) {
    setSubjects(current =>
      current.map(subject =>
        subject.id === id ? { ...subject, ...changes } : subject
      )
    );
  }

  function completeLesson(id: string) {
    setSubjects(current =>
      current.map(subject =>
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
    setSubjects(current =>
      current.map(subject =>
        subject.id === id
          ? {
              ...subject,
              completedLessons: Math.max(0, subject.completedLessons - 1),
            }
          : subject
      )
    );
  }

  function deleteSubject(id: string) {
    setSubjects(current => current.filter(subject => subject.id !== id));
  }

  const sortedSubjects = useMemo(
    () => [...subjects].sort((a, b) => priority(b) - priority(a)),
    [subjects]
  );

  const totalLessonsCount = subjects.reduce((sum, s) => sum + s.totalLessons, 0);
  const completedLessons = subjects.reduce((sum, s) => sum + s.completedLessons, 0);
  const remainingLessons = Math.max(0, totalLessonsCount - completedLessons);

  const progress = totalLessonsCount
    ? Math.round((completedLessons / totalLessonsCount) * 100)
    : 0;

  const plan = useMemo(
    () => makePlan(subjects, dailyHours),
    [subjects, dailyHours]
  );

  const scheduledCount = plan.reduce((sum, day) => sum + day.tasks.length, 0);

  const incompleteSubjects = subjects.filter(
    subject => !subject.examDate || subject.totalLessons < 1
  );

  if (!loaded) {
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center">
        جارٍ تحميل خطتك الدراسية...
      </div>
    );
  }

  return (
    <main
      dir="rtl"
      className="mx-auto w-full max-w-6xl space-y-6 px-3 pb-12 pt-5 sm:px-6"
    >
      {/* غلاف دفتر الخطة */}
      <header
        className="relative overflow-hidden rounded-sm border border-[#d8cdb5] bg-[#fffdf5] p-5 shadow-[0_8px_28px_rgba(72,59,39,0.13)] sm:p-7"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0px, transparent 39px, rgba(116,151,177,0.20) 40px)",
        }}
      >
        <div className="absolute bottom-0 right-0 top-0 w-2 border-l border-[#d58d8d]/60 bg-[#f7f1e4]/50" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-full border-2 border-[#78968b] text-[#477e75]">
              <NotebookPen className="size-6" />
            </div>

            <div>
              <p className="font-board text-xs text-[#8a8171]">
                دفتر التنظيم والمذاكرة
              </p>

              <h1 className="font-board text-2xl font-bold text-[#344c65]">
                خطتي الدراسية
              </h1>

              <p className="mt-1 text-sm text-[#65716d]">
                خطة واضحة من اليوم حتى موعد الاختبار.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 font-board text-sm text-[#476b68]">
            <span className="border-b border-dashed border-[#a8b7a8] px-2 py-1">
              {subjects.length} مواد
            </span>

            <span className="border-b border-dashed border-[#a8b7a8] px-2 py-1">
              {remainingLessons} درس متبقٍ
            </span>

            <span className="border-b border-dashed border-[#a8b7a8] px-2 py-1">
              {progress}% إنجاز
            </span>
          </div>
        </div>
      </header>

      {/* جدول الخطة الدراسية في بداية الصفحة */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-board text-xl font-bold text-[#344c65]">
              جدول المذاكرة حتى الاختبارات
            </h2>

            <p className="mt-1 font-board text-xs text-[#8a8171]">
              من اليوم وحتى آخر اختبار، مع تخصيص وقت للمراجعة.
            </p>
          </div>

          <span className="flex items-center gap-1 border border-[#a8b7a8] bg-[#eaf1e9] px-3 py-2 font-board text-xs font-semibold text-[#477e75]">
            <RefreshCw className="size-3" />
            {scheduledCount} مهمة
          </span>
        </div>

        <div
          className="overflow-hidden border border-[#d8cdb5] bg-[#fffdf5] p-3 shadow-sm sm:p-4"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, rgba(116,151,177,0.17) 36px)",
          }}
        >
          <div className="mb-3 flex items-center justify-between gap-2 font-board text-sm text-[#476b68]">
            <span className="flex items-center gap-2 font-semibold">
              <Clock3 className="size-4" />
              وقت المذاكرة اليومي
            </span>

            <strong>{dailyHours} ساعة</strong>
          </div>

          <input
            type="range"
            min={1}
            max={12}
            step={0.5}
            value={dailyHours}
            onChange={event => setDailyHours(Number(event.target.value))}
            className="w-full accent-[#477e75]"
          />

          <div className="mt-1 flex justify-between font-board text-xs text-[#8a8171]">
            <span>ساعة</span>
            <span>12 ساعة</span>
          </div>

          <p className="mt-2 font-board text-xs text-[#8a8171]">
            كل حصة مذاكرة محسوبة بـ45 دقيقة.
          </p>

          {incompleteSubjects.length > 0 && (
            <p className="mt-3 border border-[#c29c79] bg-[#f7eee2] p-2 font-board text-xs leading-6 text-[#805d3d]">
              أكملي موعد الاختبار وعدد الدروس للمواد القديمة حتى تدخل في الجدول.
            </p>
          )}

          {plan.length === 0 ? (
            <div className="py-8 text-center font-board text-sm text-[#8a8171]">
              أضيفي مادة وحددي موعد اختبارها، وسيظهر جدولك هنا.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[650px] border-collapse font-board text-right text-xs sm:text-sm">
                <thead>
                  <tr className="text-[#344c65]">
                    <th className="border border-dashed border-[#b9ad96] bg-[#f5f0e4] p-3">
                      اليوم والتاريخ
                    </th>

                    <th className="border border-dashed border-[#b9ad96] bg-[#f5f0e4] p-3">
                      المادة
                    </th>

                    <th className="border border-dashed border-[#b9ad96] bg-[#f5f0e4] p-3">
                      الدروس
                    </th>

                    <th className="border border-dashed border-[#b9ad96] bg-[#f5f0e4] p-3">
                      المراجعة
                    </th>

                    <th className="border border-dashed border-[#b9ad96] bg-[#f5f0e4] p-3">
                      المهام والاختبارات
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {plan.map((day, index) => {
                    const lessons = day.tasks.filter(task => task.type === "lesson");
                    const reviews = day.tasks.filter(task => task.type === "review");
                    const exams = day.tasks.filter(task => task.type === "exam");

                    return (
                      <tr key={day.date} className="text-[#46534e]">
                        <td className="border border-dashed border-[#c8bba2] p-3 align-top font-semibold text-[#344c65]">
                          <div>
                            {index === 0
                              ? "اليوم"
                              : index === 1
                                ? "غدًا"
                                : formatDay(day.date)}
                          </div>

                          <div className="mt-1 text-[10px] font-normal text-[#8a8171]">
                            {day.date}
                          </div>
                        </td>

                        <td className="border border-dashed border-[#c8bba2] p-3 align-top">
                          {[...new Set(day.tasks.map(task => task.name))].join("، ") || "—"}
                        </td>

                        <td className="border border-dashed border-[#c8bba2] p-3 align-top">
                          {lessons.length > 0 ? (
                            <div className="space-y-2">
                              {lessons.map((task, i) => (
                                <p key={`${task.id}-${i}`}>
                                  {task.name}: الدرس {task.lessonNumber}
                                </p>
                              ))}
                            </div>
                          ) : "—"}
                        </td>

                        <td className="border border-dashed border-[#c8bba2] p-3 align-top text-[#956d3d]">
                          {reviews.length > 0 ? (
                            <div className="space-y-2">
                              {reviews.map(task => (
                                <p key={task.id}>
                                  مراجعة {task.name}
                                </p>
                              ))}
                            </div>
                          ) : "—"}
                        </td>

                        <td className="border border-dashed border-[#c8bba2] p-3 align-top">
                          {exams.length > 0 ? (
                            <div className="space-y-2 font-bold text-[#34536b]">
                              {exams.map(task => (
                                <p key={task.id}>
                                  اختبار {task.name}
                                </p>
                              ))}
                            </div>
                          ) : day.tasks.length === 0 ? (
                            <span className="text-[#8a8171]">
                              وقت احتياطي
                            </span>
                          ) : (
                            "مذاكرة"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-3 text-center font-board text-[10px] text-[#8a8171]">
            يمكنك تمرير الجدول أفقيًا لرؤية جميع الأعمدة.
          </p>
        </div>
      </section>

      {/* التقدم */}
      <section
        className="relative overflow-hidden border border-[#d8cdb5] bg-[#fffdf5] p-4 shadow-sm sm:p-5"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0px, transparent 39px, rgba(116,151,177,0.15) 40px)",
        }}
      >
        <div className="mb-3 flex items-center justify-between font-board">
          <div className="flex items-center gap-2 font-bold text-[#476b68]">
            <Target className="size-5" />
            تقدمي في الدراسة
          </div>

          <span className="font-bold text-[#477e75]">
            {completedLessons} / {totalLessonsCount}
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full border border-[#c8bba2] bg-[#eee8d9]">
          <div
            className="h-full rounded-full bg-[#668f82] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="mt-3 font-board text-sm text-[#65716d]">
          أنجزتِ {completedLessons} درسًا، وبقي {remainingLessons} درسًا.
        </p>
      </section>

      {/* إضافة مادة */}
      <section className="overflow-hidden border border-[#d8cdb5] bg-[#fffdf5] shadow-sm">
        <button
          type="button"
          onClick={() => setShowAddForm(value => !value)}
          className="flex w-full items-center justify-between p-4 text-right"
        >
          <span className="flex items-center gap-2 font-board font-bold text-[#476b68]">
            <Plus className="size-5" />
            إضافة مادة جديدة
          </span>

          {showAddForm ? <ChevronUp /> : <ChevronDown />}
        </button>

        {showAddForm && (
          <form
            onSubmit={addSubject}
            className="space-y-4 border-t border-dashed border-[#c8bba2] p-4"
          >
            <div>
              <label className="mb-2 block font-board text-sm font-semibold text-[#476b68]">
                اسم المادة
              </label>

              <input
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder="مثلاً: الرياضيات"
                className="w-full rounded-sm border border-[#c8bba2] bg-[#fffef9] px-3 py-3 text-sm text-[#303a3b] outline-none focus:ring-2 focus:ring-[#78968b]"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block font-board text-sm font-semibold text-[#476b68]">
                  موعد الاختبار
                </label>

                <input
                  type="date"
                  min={getToday()}
                  value={examDate}
                  onChange={event => setExamDate(event.target.value)}
                  className="w-full rounded-sm border border-[#c8bba2] bg-[#fffef9] px-3 py-3 text-sm"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block font-board text-sm font-semibold text-[#476b68]">
                  عدد الدروس
                </label>

                <input
                  type="number"
                  min={1}
                  max={300}
                  value={newSubjectLessons}
                  onChange={event => setNewSubjectLessons(Number(event.target.value))}
                  className="w-full rounded-sm border border-[#c8bba2] bg-[#fffef9] px-3 py-3 text-sm"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-sm bg-[#477e75] px-4 font-board font-semibold text-white"
            >
              <Plus className="size-4" />
              إضافة إلى دفتر الخطة
            </button>
          </form>
        )}
      </section>

      {/* المواد */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-board text-xl font-bold text-[#344c65]">
              موادي الدراسية
            </h2>

            <p className="mt-1 font-board text-xs text-[#8a8171]">
              تابعي تقدمك وموعد اختبار كل مادة.
            </p>
          </div>

          <span className="font-board text-xs text-[#8a8171]">
            {subjects.length} مواد
          </span>
        </div>

        {subjects.length === 0 ? (
          <div className="border border-dashed border-[#c8bba2] bg-[#fffdf5] p-7 text-center font-board">
            <BookOpen className="mx-auto mb-2 size-8 text-[#78968b]" />
            <p className="font-semibold text-[#476b68]">
              دفترك ما زال فارغًا
            </p>
            <p className="mt-1 text-xs text-[#8a8171]">
              أضيفي أول مادة لتكوين خطتك.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sortedSubjects.map((subject, index) => {
              const left = Math.max(0, subject.totalLessons - subject.completedLessons);

              const subjectProgress = subject.totalLessons
                ? Math.round((subject.completedLessons / subject.totalLessons) * 100)
                : 0;

              const days = daysBetween(subject.examDate);
              const needsSetup = !subject.examDate || subject.totalLessons < 1;

              return (
                <article
                  key={subject.id}
                  className="border border-[#d8cdb5] bg-[#fffdf5] p-4 shadow-sm"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(to bottom, transparent 0px, transparent 39px, rgba(116,151,177,0.13) 40px)",
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#78968b] font-board font-bold text-[#477e75]">
                        {index + 1}
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-board font-bold text-[#344c65]">
                          {subject.name}
                        </h3>

                        <p className="mt-1 font-board text-xs text-[#8a8171]">
                          {needsSetup
                            ? "أكملي بيانات المادة"
                            : days === 0
                              ? "موعد الاختبار اليوم"
                              : days < 0
                                ? "انتهى موعد الاختبار"
                                : `الاختبار بعد ${days} يوم`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteSubject(subject.id)}
                      className="rounded-lg p-2 text-[#9b7770]"
                      aria-label="حذف المادة"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  {needsSetup ? (
                    <div className="mt-4 space-y-3">
                      <label className="block font-board text-xs">
                        موعد الاختبار
                      </label>

                      <input
                        type="date"
                        min={getToday()}
                        value={subject.examDate}
                        onChange={event =>
                          updateSubject(subject.id, { examDate: event.target.value })
                        }
                        className="w-full border border-[#c8bba2] bg-[#fffef9] p-2 text-sm"
                      />

                      <label className="block font-board text-xs">
                        عدد الدروس
                      </label>

                      <input
                        type="number"
                        min={1}
                        max={300}
                        value={subject.totalLessons || ""}
                        onChange={event =>
                          updateSubject(subject.id, {
                            totalLessons: Math.max(0, Number(event.target.value)),
                          })
                        }
                        placeholder="عدد الدروس"
                        className="w-full border border-[#c8bba2] bg-[#fffef9] p-2 text-sm"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="mt-4 flex items-center justify-between font-board text-xs">
                        <span className="text-[#8a8171]">
                          {subject.completedLessons} من {subject.totalLessons} درس
                        </span>

                        <span className="font-bold text-[#477e75]">
                          {subjectProgress}%
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#eee8d9]">
                        <div
                          className="h-full rounded-full bg-[#668f82]"
                          style={{ width: `${subjectProgress}%` }}
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="font-board text-xs text-[#8a8171]">
                          {left > 0 ? `${left} درس متبقٍ` : "اكتملت المادة"}
                        </span>

                        <div className="flex items-center gap-2">
                          {subject.completedLessons > 0 && (
                            <button
                              type="button"
                              onClick={() => undoLesson(subject.id)}
                              className="border border-[#c8bba2] px-3 py-2 font-board text-xs"
                            >
                              تراجع
                            </button>
                          )}

                          {left > 0 && (
                            <button
                              type="button"
                              onClick={() => completeLesson(subject.id)}
                              className="flex items-center gap-1 bg-[#477e75] px-3 py-2 font-board text-xs font-semibold text-white"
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

      <p className="pb-3 text-center font-board text-xs text-[#8a8171]">
        تُحفظ خطتك تلقائيًا على هذا الجهاز.
      </p>
    </main>
  );
}
