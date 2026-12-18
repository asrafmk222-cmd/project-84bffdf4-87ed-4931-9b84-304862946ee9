import { useState } from "react";

export function StudyPlanner() {
  const [subject, setSubject] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);

  function addSubject() {
    if (!subject.trim()) return;

    setSubjects([...subjects, subject.trim()]);
    setSubject("");
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 p-5">
      <h1 className="mb-2 text-2xl font-bold text-teal-800">
        خطتي الدراسية
      </h1>

      <p className="mb-6 text-gray-600">
        نظّمي موادك واستعدّي لاختباراتك.
      </p>

      <div className="flex gap-2">
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="اكتبي اسم المادة"
          className="min-w-0 flex-1 rounded-lg border p-3"
        />

        <button
          onClick={addSubject}
          className="rounded-lg bg-teal-700 px-5 text-white"
        >
          إضافة
        </button>
      </div>

      <div className="mt-6 space-y-3">
        {subjects.map((item, index) => (
          <div
            key={index}
            className="rounded-lg border bg-white p-4"
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
