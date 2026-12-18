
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

function getCueLabel(tone: LessonCue["tone"]) {
  switch (tone) {
    case "example":
      return "مثال تطبيقي";
    case "formula":
      return "قانون أو معادلة";
    case "detail":
      return "توضيح";
    default:
      return "الفكرة الرئيسية";
  }
}

function getVisibleText(text: string, progress: number) {
  const characters = Array.from(text);
  const count = Math.floor(characters.length * progress);
  return characters.slice(0, count).join("");
}

function EquationCard({ text }: { text: string }) {
  return (
    <div className="my-6 py-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-sky-800">
        <span className="flex size-8 items-center justify-center rounded-lg bg-sky-50 text-lg">
          ∑
        </span>
        قانون أو معادلة
      </div>

      <div
        dir="auto"
        className="overflow-x-auto border-y border-sky-200 bg-sky-50/70 px-4 py-5 text-center font-mono text-xl font-bold leading-relaxed text-slate-800 sm:text-2xl"
      >
        {text}
      </div>
    </div>
  );
}

function CueContent({
  cue,
  active,
  progress,
}: {
  cue: LessonCue;
  active: boolean;
  progress: number;
}) {
  const visibleText = active
    ? getVisibleText(cue.text, progress)
    : cue.text;

  if (isEquation(cue)) {
    return <EquationCard text={visibleText} />;
  }

  return (
    <div className="my-5">
      <div className="mb-2 text-xs font-bold text-teal-700">
        {getCueLabel(cue.tone)}
        {active && progress < 1 ? (
          <span className="mr-2 inline-block animate-pulse">●</span>
        ) : null}
      </div>

      <p
        dir="auto"
        className="whitespace-pre-wrap text-base font-medium leading-[2.2] text-slate-800 sm:text-lg"
      >
        {visibleText}
        {active && progress < 1 ? (
          <span className="mr-0.5 inline-block h-5 w-0.5 animate-pulse bg-teal-600 align-middle" />
        ) : null}
      </p>
    </div>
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
    <section className="my-9 py-2">
      <h3 className="mb-6 flex items-center gap-2 text-base font-bold text-teal-800 sm:text-lg">
        <span className="flex size-8 items-center justify-center rounded-lg bg-teal-50">
          ◈
        </span>
        توضيح بصري
      </h3>

      {diagram.kind === "mindmap" ? (
        <div className="mx-auto max-w-3xl py-3">
          <div className="mx-auto max-w-sm rounded-2xl border-2 border-teal-500 bg-teal-50 px-5 py-4 text-center font-extrabold leading-8 text-teal-900 shadow-sm">
            {title}
          </div>

          <div className="mx-auto h-7 w-0.5 bg-teal-400" />

          <div className="relative">
            <div className="absolute right-[12.5%] left-[12.5%] top-0 h-0.5 bg-teal-300" />

            <div className="grid grid-cols-2 gap-x-3 gap-y-5 pt-0 sm:grid-cols-3 sm:gap-x-5">
              {labels.map((label, index) => (
                <div
                  key={`${label}-${index}`}
                  className="relative flex flex-col items-center"
                >
                  <div className="h-5 w-0.5 bg-teal-300" />

                  <div className="w-full rounded-xl border border-sky-200 bg-sky-50 px-3 py-4 text-center text-sm font-semibold leading-7 text-slate-800 sm:text-base">
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {diagram.kind === "flow" ? (
        <div className="flex flex-col items-center gap-2">
          {labels.map((label, index) => (
            <div
              key={`${label}-${index}`}
              className="w-full max-w-md text-center"
            >
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 font-bold leading-7 text-slate-800">
                {label}
              </div>

              {index < labels.length - 1 ? (
                <div className="py-1 text-2xl font-bold text-teal-600">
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
              className={`rounded-xl border p-4 ${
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
              className="w-full max-w-md text-center"
            >
              <div className="rounded-full border-2 border-teal-300 bg-teal-50 px-4 py-3 font-bold leading-7 text-teal-900">
                {label}
              </div>

              {index < labels.length - 1 ? (
                <div className="py-1 text-2xl font-bold text-teal-600">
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
                    className={
                      rowIndex % 2 === 0 ? "bg-white" : "bg-slate-50"
                    }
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
                className="rounded-lg border border-teal-200 bg-teal-50 p-3 font-medium leading-7"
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
}: {
  point: LessonPoint;
  pointIndex: number;
  activePointIndex: number;
  activeCueIndex: number;
  cueProgress: number;
}) {
  const isActivePoint = pointIndex === activePointIndex;
  const isPastPoint = pointIndex < activePointIndex;

  const visibleCueCount = isPastPoint
    ? point.cues.length
    : Math.min(activeCueIndex + 1, point.cues.length);

  const shouldShowDiagram =
    isPastPoint ||
    (isActivePoint &&
      activeCueIndex >= point.cues.length - 1 &&
      cueProgress >= 1);

  return (
    <section
      id={`lesson-point-${pointIndex}`}
      className="scroll-mt-6 py-2"
    >
      <h2 className="mb-4 text-xl font-extrabold leading-relaxed text-slate-900 sm:text-2xl">
        {point.title}
      </h2>

      <div>
        {point.cues.slice(0, visibleCueCount).map((cue, cueIndex) => {
          const isCurrent =
            isActivePoint && cueIndex === activeCueIndex;

          const isPast =
            isPastPoint ||
            (isActivePoint && cueIndex < activeCueIndex);

          const progress = isPast
            ? 1
            : isCurrent
              ? cueProgress
              : 0;

          return (
            <CueContent
              key={`${pointIndex}-${cueIndex}`}
              cue={cue}
              active={isCurrent}
              progress={progress}
            />
          );
        })}
      </div>

      {shouldShowDiagram ? (
        <Diagram
          diagram={point.diagram}
          title={point.title}
        />
      ) : null}
    </section>
  );
}

export function Whiteboard({
  lesson,
  pointIndex,
  cueIndex,
  cueProgress,
}: WhiteboardProps) {
  const [writingProgress, setWritingProgress] = useState(0);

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

  useEffect(() => {
    setWritingProgress(0);

    const point = lesson.points[pointIndex];
    const cue = point?.cues[cueIndex];

    if (!cue) return;

    const characters = Array.from(cue.text).length;

    const duration = Math.min(
      20000,
      Math.max(5000, characters * 85),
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

  const progress = currentCue
    ? Math.max(
        writingProgress,
        Math.max(0, Math.min(1, cueProgress)),
      )
    : 1;

  const visiblePoints = lesson.points.slice(
    0,
    Math.min(pointIndex + 1, lesson.points.length),
  );

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-[70vh] w-full max-w-5xl bg-white px-5 py-6 sm:px-8 sm:py-9"
    >
      <style>{`
        @keyframes wb-cursor-blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }

        .wb-writing-cursor {
          animation: wb-cursor-blink 900ms step-end infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .wb-writing-cursor {
            animation: none;
          }
        }
      `}</style>

      <header className="mb-8 border-b border-teal-100 pb-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-teal-700">
          <span className="size-2 rounded-full bg-teal-500" />
          السبورة التعليمية
        </div>

        <h1 className="text-2xl font-extrabold leading-relaxed text-slate-900 sm:text-3xl">
          {lesson.title}
        </h1>

        <p className="mt-2 text-sm leading-7 text-slate-500">
          {currentCue && progress < 1
            ? "يتم كتابة الشرح على السبورة..."
            : "مساحة الشرح والتوضيح"}
        </p>
      </header>

      <div className="min-h-[350px]">
        {visiblePoints.map((point, index) => (
          <LessonSection
            key={`${index}-${point.title}`}
            point={point}
            pointIndex={index}
            activePointIndex={pointIndex}
            activeCueIndex={cueIndex}
            cueProgress={progress}
          />
        ))}

        {currentCue && progress < 1 ? (
          <span
            aria-hidden="true"
            className="wb-writing-cursor mr-1 inline-block h-5 w-0.5 bg-teal-600 align-middle"
          />
        ) : null}
      </div>

      {pointIndex >= lesson.points.length - 1 &&
      cueIndex >= (currentPoint?.cues.length ?? 1) - 1 &&
      progress >= 1 ? (
        <footer className="mt-8 border-t border-teal-100 pt-5 text-center">
          <p className="font-bold leading-7 text-teal-800">
            انتهى شرح الدرس
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            يمكنك مراجعة الشرح السابق.
          </p>
        </footer>
      ) : null}
    </main>
  );
}
