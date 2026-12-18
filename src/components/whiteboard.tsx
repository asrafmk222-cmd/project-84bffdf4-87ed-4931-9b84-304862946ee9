
import { useEffect, useState } from "react";
import type {
  Lesson,
  LessonDiagram,
  LessonPoint,
  LessonCue,
} from "@/lib/lesson";

interface WhiteboardProps {
  lesson: Lesson;
  pointIndex: number;
  cueIndex: number;
  cueProgress: number;
}

function isEquation(cue: LessonCue) {
  return (
    cue.tone === "formula" ||
    /[=+\-×÷√∑∫<>→↔]/.test(cue.text)
  );
}

function getCueStyle(tone: LessonCue["tone"]) {
  switch (tone) {
    case "example":
      return {
        card: "border-amber-300 bg-amber-50",
        label: "مثال تطبيقي",
        labelStyle: "bg-amber-100 text-amber-800",
        dot: "bg-amber-500",
      };
    case "formula":
      return {
        card: "border-sky-300 bg-sky-50",
        label: "قانون أو معادلة",
        labelStyle: "bg-sky-100 text-sky-800",
        dot: "bg-sky-500",
      };
    case "detail":
      return {
        card: "border-violet-200 bg-violet-50",
        label: "توضيح",
        labelStyle: "bg-violet-100 text-violet-800",
        dot: "bg-violet-500",
      };
    default:
      return {
        card: "border-teal-200 bg-teal-50",
        label: "الفكرة الرئيسية",
        labelStyle: "bg-teal-100 text-teal-800",
        dot: "bg-teal-600",
      };
  }
}

function EquationCard({ text }: { text: string }) {
  return (
    <div className="my-3 rounded-xl border-2 border-sky-300 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
          ∑
        </span>
        <span className="text-sm font-bold text-sky-800">
          المعادلة أو القانون
        </span>
      </div>

      <div
        dir="auto"
        className="overflow-x-auto rounded-lg bg-sky-50 px-3 py-5 text-center font-mono text-xl font-bold leading-relaxed text-slate-800 sm:text-2xl"
      >
        {text}
      </div>

      <p className="mt-3 text-xs leading-6 text-slate-600">
        اقرأ الرموز والعلاقات كما وردت في الدرس.
      </p>
    </div>
  );
}

function CueCard({
  cue,
  active,
  progress,
  revealDelayMs,
}: {
  cue: LessonCue;
  active: boolean;
  progress: number;
  revealDelayMs: number;
}) {
  const style = getCueStyle(cue.tone);

  // Array.from يحافظ على الحروف العربية المركبة أثناء الكتابة التدريجية.
  const characters = Array.from(cue.text);

  const visibleText =
    active && progress < 1
      ? characters
          .slice(
            0,
            Math.max(1, Math.ceil(characters.length * progress)),
          )
          .join("")
      : cue.text;

  return (
    <article
      style={{ animationDelay: `${revealDelayMs}ms` }}
      className={`wb-card-enter rounded-2xl border p-4 shadow-sm transition-all duration-500 sm:p-5 ${
        style.card
      } ${
        active
          ? "ring-2 ring-teal-500 ring-offset-2 shadow-md"
          : "opacity-95"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${style.labelStyle}`}
        >
          {style.label}
        </span>

        {active ? (
          <span className="text-xs font-semibold text-teal-700">
            جاري الشرح
          </span>
        ) : null}
      </div>

      {isEquation(cue) ? (
        <EquationCard text={visibleText} />
      ) : (
        <p
          dir="auto"
          className="whitespace-pre-wrap text-base font-medium leading-[2.1] text-slate-800 sm:text-lg"
        >
          {visibleText}
        </p>
      )}
    </article>
  );
}

function Diagram({
  diagram,
  title,
}: {
  diagram: LessonDiagram;
  title: string;
}) {
  const labels = diagram.labels;

  if (diagram.kind === "none" || labels.length === 0) {
    return null;
  }

  return (
    <section className="wb-diagram-enter mt-6 rounded-2xl border border-teal-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center gap-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-teal-100 text-lg text-teal-800">
          ◈
        </span>
        <h3 className="font-bold text-slate-800">
          توضيح بصري: {title}
        </h3>
      </div>

      {diagram.kind === "mindmap" ? (
        <div className="space-y-4">
          <div className="mx-auto max-w-sm rounded-2xl border-2 border-teal-500 bg-teal-50 p-4 text-center font-bold leading-8 text-teal-900">
            {title}
          </div>

          <div className="mx-auto h-6 w-0.5 bg-teal-300" />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {labels.map((label, index) => (
              <div
                key={`${label}-${index}`}
                style={{ animationDelay: `${index * 140}ms` }}
                className="wb-diagram-item relative rounded-xl border border-sky-200 bg-sky-50 p-4 text-center font-semibold leading-7 text-slate-800"
              >
                <span className="mb-2 block text-xs font-bold text-sky-700">
                  فرع {index + 1}
                </span>
                {label}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {diagram.kind === "flow" ? (
        <div className="flex flex-col items-center gap-2">
          {labels.map((label, index) => (
            <div
              key={`${label}-${index}`}
              style={{ animationDelay: `${index * 180}ms` }}
              className="wb-diagram-item w-full max-w-md"
            >
              <div className="rounded-xl border-2 border-sky-200 bg-sky-50 p-4 text-center font-bold leading-7 text-slate-800">
                <span className="mb-1 block text-xs text-sky-700">
                  المرحلة {index + 1}
                </span>
                {label}
              </div>

              {index < labels.length - 1 ? (
                <div className="py-1 text-center text-2xl font-bold text-teal-600">
                  ↓
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {diagram.kind === "compare" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {labels.map((label, index) => (
            <div
              key={`${label}-${index}`}
              style={{ animationDelay: `${index * 160}ms` }}
              className={`wb-diagram-item rounded-xl border-2 p-4 ${
                index % 2 === 0
                  ? "border-teal-200 bg-teal-50"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              <span className="mb-2 block text-xs font-bold text-slate-500">
                {index === 0 ? "الجانب الأول" : `الجانب ${index + 1}`}
              </span>
              <p className="text-center font-bold leading-8 text-slate-800">
                {label}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {diagram.kind === "cycle" ? (
        <div className="flex flex-col items-center gap-2">
          {labels.map((label, index) => (
            <div
              key={`${label}-${index}`}
              style={{ animationDelay: `${index * 180}ms` }}
              className="wb-diagram-item w-full max-w-md"
            >
              <div className="rounded-full border-2 border-teal-300 bg-teal-50 px-4 py-3 text-center font-bold leading-7 text-teal-900">
                {label}
              </div>
              {index < labels.length - 1 ? (
                <div className="py-1 text-center text-2xl font-bold text-teal-600">
                  ↓
                </div>
              ) : null}
            </div>
          ))}
          <div className="mt-2 rounded-full border border-amber-300 bg-amber-50 px-5 py-2 text-sm font-bold text-amber-800">
            تتكرر الدورة
          </div>
        </div>
      ) : null}

      {diagram.kind === "table" ? (
        diagram.headers?.length && diagram.rows?.length ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[280px] border-collapse text-right text-sm">
              <thead>
                <tr className="bg-teal-100">
                  {diagram.headers.map((header, index) => (
                    <th
                      key={`${header}-${index}`}
                      className="border border-teal-200 p-3 font-bold text-teal-900"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {diagram.rows.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    className={rowIndex % 2 === 0 ? "bg-white" : "bg-slate-50"}
                  >
                    {row.map((cell, cellIndex) => (
                      <td
                        key={`${rowIndex}-${cellIndex}`}
                        className="border border-slate-200 p-3 leading-7 text-slate-800"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {labels.map((label, index) => (
              <div
                key={`${label}-${index}`}
                style={{ animationDelay: `${index * 140}ms` }}
                className="wb-diagram-item rounded-lg border border-teal-200 bg-teal-50 p-3 font-medium leading-7"
              >
                {label}
              </div>
            ))}
          </div>
        )
      ) : null}
    </section>
  );
}

function LessonSection({
  point,
  pointIndex,
  activePointIndex,
  activeCueIndex,
  cueProgress,
  lessonTitle,
}: {
  point: LessonPoint;
  pointIndex: number;
  activePointIndex: number;
  activeCueIndex: number;
  cueProgress: number;
  lessonTitle: string;
}) {
  const isActivePoint = pointIndex === activePointIndex;

  return (
    <section
      id={`lesson-point-${pointIndex}`}
      className={`scroll-mt-6 rounded-3xl border p-4 sm:p-6 ${
        isActivePoint
          ? "border-teal-300 bg-white shadow-md"
          : "border-slate-200 bg-white/80"
      }`}
    >
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-lg font-bold text-white">
          {pointIndex + 1}
        </span>

        <div className="min-w-0 flex-1">
          <span className="text-xs font-bold text-teal-700">
            المحور {pointIndex + 1}
          </span>
          <h2 className="mt-1 text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
            {point.title}
          </h2>
        </div>

        {isActivePoint ? (
          <span className="shrink-0 rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
            الآن
          </span>
        ) : null}
      </div>

      <div className="space-y-4">
        {point.cues.map((cue, cueIndex) => {
          const isCurrent =
            isActivePoint && cueIndex === activeCueIndex;

          const isPast =
            pointIndex < activePointIndex ||
            (isActivePoint && cueIndex < activeCueIndex);

          const progress = isPast
            ? 1
            : isCurrent
              ? Math.max(0, Math.min(1, cueProgress))
              : 1;

          return (
            <CueCard
              key={`${pointIndex}-${cueIndex}`}
              cue={cue}
              active={isCurrent}
              progress={progress}
              revealDelayMs={Math.min(cueIndex * 220, 1100)}
            />
          );
        })}
      </div>

      <Diagram
        diagram={point.diagram}
        title={point.title || lessonTitle}
      />
    </section>
  );
}

export function Whiteboard({
  lesson,
  pointIndex,
  cueIndex,
  cueProgress,
}: WhiteboardProps) {
  useEffect(() => {
    const element = document.getElementById(
      `lesson-point-${pointIndex}`,
    );

    if (element) {
      element.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [pointIndex]);

  const [writingProgress, setWritingProgress] = useState(0);

  useEffect(() => {
    setWritingProgress(0);

    const point = lesson.points[pointIndex];
    const cue = point?.cues[cueIndex];

    if (!cue) return;

    const words = cue.text.trim().split(/\s+/).filter(Boolean);

    // وقت أطول قليلًا للنصوص الطويلة، مع حد أعلى حتى لا يصبح الانتظار مملًا.
    const duration = Math.min(
      22000,
      Math.max(4500, words.length * 500),
    );

    let frameId = 0;
    let startTime = 0;
    let cancelled = false;

    const animate = (timestamp: number) => {
      if (cancelled) return;

      if (!startTime) startTime = timestamp;

      const progress = Math.min(
        1,
        (timestamp - startTime) / duration,
      );

      setWritingProgress(progress);

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
    };
  }, [lesson, pointIndex, cueIndex]);

  if (!lesson.points.length) return null;

  const currentPoint = lesson.points[pointIndex];
  const currentCue = currentPoint?.cues[cueIndex];

  const progress =
    currentCue && cueProgress > 0
      ? Math.max(writingProgress, cueProgress)
      : writingProgress;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">
      <style>{`
        @keyframes wb-card-appear {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes wb-diagram-appear {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.99);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .wb-card-enter {
          animation: wb-card-appear 650ms cubic-bezier(.2,.7,.2,1) both;
        }

        .wb-diagram-enter {
          animation: wb-diagram-appear 750ms ease-out both;
          animation-delay: 250ms;
        }

        .wb-diagram-item {
          animation: wb-card-appear 550ms ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .wb-card-enter,
          .wb-diagram-enter,
          .wb-diagram-item {
            animation: none !important;
          }
        }
      `}</style>

      <header className="wb-card-enter rounded-3xl border border-teal-200 bg-gradient-to-l from-teal-50 via-white to-sky-50 p-5 shadow-sm sm:p-7">
        <span className="text-sm font-bold text-teal-700">
          شرح الدرس
        </span>

        <h1 className="mt-2 text-2xl font-extrabold leading-relaxed text-slate-900 sm:text-3xl">
          {lesson.title}
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-600">
          شرح منظم يجمع الأفكار والتوضيحات والمعادلات والمخططات.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
            {lesson.points.length} محاور
          </span>
          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800">
            شرح بصري
          </span>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            أمثلة وقوانين
          </span>
        </div>
      </header>

      {lesson.points.map((point, index) => (
        <LessonSection
          key={`${index}-${point.title}`}
          point={point}
          pointIndex={index}
          activePointIndex={pointIndex}
          activeCueIndex={cueIndex}
          cueProgress={progress}
          lessonTitle={lesson.title}
        />
      ))}

      <footer className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-center">
        <p className="font-bold leading-7 text-teal-900">
          انتهى عرض محاور الدرس
        </p>
        <p className="mt-1 text-sm leading-6 text-teal-700">
          يمكنك الرجوع إلى أي محور ومراجعته مرة أخرى.
        </p>
      </footer>
    </div>
  );
}
