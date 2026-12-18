import { useEffect, useState } from "react";

const STORAGE_KEY = "study-planner-data";

export function StudyPlanner() {
  const [subject, setSubject] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // استعادة الخطة المحفوظة عند فتح الصفحة
  useEffect(() => {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY);

      if (savedData) {
        const parsedData = JSON.parse(savedData);

        if (Array.isArray(parsedData)) {
          setSubjects(
            parsedData.filter(
              (item): item is string => typeof item === "string"
            )
          );
        }
      }
    } catch (error) {
      console.error("تعذر تحميل الخطة المحفوظة:", error);
    }

    setIsLoaded(true);
  }, []);

  // حفظ الخطة تلقائيًا عند كل تغيير
  useEffect(() => {
    if (!isLoaded) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(subjects)
      );
    } catch (error) {
      console.error("تعذر حفظ الخطة:", error);
    }
  }, [subjects, isLoaded]);

  function addSubject() {
    const newSubject = subject.trim();

    if (!newSubject) return;

    setSubjects((previous) => [...previous, newSubject]);
    setSubject("");
  }

  function deleteSubject(index: number) {
    setSubjects((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 p-5">
      <h1 className="mb-2 text-2xl font-bold text-teal-800">
        خطتي الدراسية
      </h1>

      <p className="mb-2 text-gray-600">
        نظّمي موادك واستعدّي لاختباراتك.
      </p>

      <p className="mb-6 text-sm text-teal-700">
        {isLoaded ? "✓ تُحفظ خطتك تلقائيًا" : "جارٍ تحميل خطتك..."}
      </p>

      <div className="flex gap-2">
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addSubject();
          }}
          placeholder="اكتبي اسم المادة"
          className="min-w-0 flex-1 rounded-lg border p-3"
        />

        <button
          onClick={addSubject}
          disabled={!isLoaded}
          className="rounded-lg bg-teal-700 px-5 text-white disabled:opacity-50"
        >
          إضافة
        </button>
      </div>

      <div className="mt-6 space-y-3">
        {subjects.map((item, index) => (
          <div
            key={`${item}-${index}`}
            className="flex items-center justify-between rounded-lg border bg-white p-4"
          >
            <span>{item}</span>

            <button
              onClick={() => deleteSubject(index)}
              className="text-sm text-red-600"
            >
              حذف
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
