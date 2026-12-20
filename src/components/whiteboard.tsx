
import { useEffect, useState } from "react";
import type {
  Lesson,
  LessonDiagram,
  LessonDrawing,
  LessonDrawingElement,
} from "@/lib/lesson";

interface WhiteboardProps {
  lesson: Lesson;
  pointIndex: number;
  cueIndex: number;
  cueProgress: number;
}

function NotebookDrawing({ drawing }: { drawing: LessonDrawing }) {
  const [visibleElements, setVisibleElements] = useState(0);

  useEffect(() => {
    setVisibleElements(0);
    let index = 0;

    const timer = window.setInterval(() => {
      index += 1;
      setVisibleElements(index);

      if (index >= drawing.elements.length) {
        window.clearInterval(timer);
      }
    }, 120);

    return () => window.clearInterval(timer);
  }, [drawing]);

  const renderElement = (
    element: LessonDrawingElement,
    index: number,
  ) => {
    if (index >= visibleElements) return null;

    const stroke = element.stroke ?? "#345f68";
    const fill = element.fill ?? "none";
    const strokeWidth = element.strokeWidth ?? 3.5;

    const common = {
      stroke,
      strokeWidth,
      strokeLinecap: "round" as const,
      strokeLinejoin: "round" as const,
      fill,
      style: {
        animation: "drawingAppear 0.65s ease-in-out both",
      },
    };

    switch (element.kind) {
      case "line":
        return (
          <line
            key={index}
            {...common}
            x1={element.x}
            y1={element.y}
            x2={element.x2}
            y2={element.y2}
          />
        );

      case "circle":
        return (
          <circle
            key={index}
            {...common}
            cx={element.x}
            cy={element.y}
            r={element.radius}
          />
        );

      case "ellipse":
        return (
          <ellipse
            key={index}
            {...common}
            cx={element.x}
            cy={element.y}
            rx={element.rx}
            ry={element.ry}
          />
        );

      case "rect":
        return (
          <rect
            key={index}
            {...common}
            x={element.x}
            y={element.y}
            width={element.width}
            height={element.height}
            rx={8}
          />
        );

      case "polygon":
        return (
          <polygon
            key={index}
            {...common}
            points={element.points}
          />
        );

      case "path":
        return (
          <path
            key={index}
            {...common}
            d={element.d}
          />
        );

      case "text":
        return (
          <text
            key={index}
            x={element.x}
            y={element.y}
            fill={element.fill ?? "#344c65"}
            fontSize={element.fontSize ?? 28}
            fontWeight={element.fontWeight ?? "600"}
            textAnchor={element.textAnchor ?? "middle"}
            stroke="none"
            style={{
              animation: "drawingAppear 0.65s ease-in-out both",
            }}
          >
            {element.text}
          </text>
        );

      default:
        return null;
    }
  };

  return (
    <div className="my-8 rounded-xl border-2 border-[#9eafa5] bg-[#fffdf5]/95 p-4 shadow-sm">
      <div className="mb-4 text-center font-board text-lg font-bold text-[#476b68]">
        {drawing.title}
      </div>

      <svg
        viewBox="0 0 1000 1000"
        className="mx-auto block h-auto w-full max-w-[720px] overflow-visible"
        role="img"
        aria-label={drawing.title}
        preserveAspectRatio="xMidYMid meet"
      >
        {drawing.elements.map(renderElement)}
      </svg>

      <style>{`
        @keyframes drawingAppear {
          from {
            opacity: 0;
            stroke-dashoffset: 1;
          }
          to {
            opacity: 1;
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </div>
  );
}

function NotebookDiagram({ diagram }: { diagram: LessonDiagram }) {
  if (diagram.kind === "none") return null;

  const labels = diagram.labels ?? [];
  const headers = diagram.headers ?? [];
  const rows = diagram.rows ?? [];

  if (diagram.kind === "table") {
    return (
      <div className="my-7 overflow-x-auto rounded-lg border-2 border-[#718b9b] bg-[#fffdf5]/90 p-3">
        <div className="mb-3 text-center font-bold text-[#34536b]">
          ملخص بصري
        </div>
        <table className="w-full border-collapse text-center text-sm sm:text-base">
          {headers.length > 0 && (
            <thead>
              <tr>
                {headers.map((header, index) => (
                  <th
                    key={index}
                    className="border border-[#9aaab0] bg-[#e8f0e9] p-3 font-bold text-[#34536b]"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className="border border-[#b5c0bd] p-3 text-[#303b40]"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (diagram.kind === "mindmap") {
    const center = labels[0];
    const branches = labels.slice(1);

    return (
      <div className="my-8 rounded-xl border border-[#b9c7b9] bg-[#f5f3e8]/80 p-4 sm:p-6">
        <div className="mx-auto w-fit max-w-full rounded-xl border-2 border-[#477e75] bg-[#e2eee5] px-5 py-3 text-center font-bold text-[#244d4b] shadow-sm">
          {center}
        </div>

        {branches.length > 0 && (
          <>
            <div className="mx-auto h-8 w-px border-r-2 border-dashed border-[#73958b]" />
            <div className="mx-auto h-px w-[85%] bg-[#73958b]" />
            <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3">
              {branches.map((branch, index) => (
                <div
                  key={index}
                  className="relative rounded-lg border border-[#a7b8aa] bg-[#fffdf5] px-3 py-3 text-center text-sm leading-7 text-[#354c4b] shadow-sm sm:text-base"
                >
                  <div className="mx-auto mb-2 h-4 w-px border-r-2 border-dashed border-[#73958b]" />
                  {branch}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  if (diagram.kind === "compare") {
    return (
      <div className="my-7 grid grid-cols-2 gap-3">
        {labels.map((label, index) => (
          <div
            key={index}
            className={`rounded-xl border-2 p-4 text-center leading-8 ${
              index % 2 === 0
                ? "border-[#779a91] bg-[#eaf1e9]"
                : "border-[#c29c79] bg-[#f7eee2]"
            }`}
          >
            <span className="font-bold text-[#354b4b]">{label}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="my-7 rounded-xl border border-[#9eafa5] bg-[#f4f1e4]/90 p-4">
      <div className="flex flex-col items-center gap-2">
        {labels.map((label, index) => (
          <div key={index} className="flex w-full flex-col items-center">
            <div className="w-full max-w-sm rounded-lg border-2 border-[#78968b] bg-[#fffdf5] px-4 py-3 text-center font-semibold leading-7 text-[#354b4b]">
              {label}
            </div>
            {index < labels.length - 1 && (
              <div className="flex h-9 flex-col items-center text-[#66877b]">
                <div className="h-5 border-r-2 border-dashed border-[#78968b]" />
                <span className="-mt-1 text-xl">↓</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Whiteboard({
  lesson,
  pointIndex,
  cueIndex,
  cueProgress,
}: WhiteboardProps) {
  const [writingProgress, setWritingProgress] = useState(0);

  const point = lesson.points[pointIndex];
  const currentCue = point?.cues[cueIndex];
  const currentText = currentCue?.text ?? "";

  useEffect(() => {
    if (!currentText) {
      setWritingProgress(0);
      return;
    }

    let frameId = 0;
    let startTime = 0;
    let cancelled = false;

    setWritingProgress(0);

    const words = currentText.trim().split(/\s+/).filter(Boolean);
    const duration = Math.min(
      18000,
      Math.max(3500, words.length * 450),
    );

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
  }, [pointIndex, cueIndex, currentText]);

  if (!point) return null;

  const lastCue = cueIndex === point.cues.length - 1;
  const showDiagram = lastCue && cueProgress >= 0.95;
  const showMindmap = point.diagram.kind === "mindmap";

  return (
    <div
      dir="rtl"
      className="relative mx-auto min-h-[75vh] w-full max-w-5xl overflow-hidden rounded-sm border border-[#d8cdb5] bg-[#fffdf5] shadow-[0_8px_28px_rgba(72,59,39,0.13)]"
      style={{
        backgroundImage:
          "repeating-linear-gradient(to bottom, transparent 0px, transparent 39px, rgba(116,151,177,0.23) 40px)",
        backgroundPosition: "0 10px",
      }}
    >
      <div className="pointer-events-none absolute bottom-0 left-0 top-0 w-[48px] border-r border-[#d58d8d]/70 bg-[#f7f1e4]/50 sm:w-[65px]" />

      <div className="pointer-events-none absolute left-[13px] top-12 flex flex-col gap-28 sm:left-5">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <span
            key={item}
            className="size-3 rounded-full border border-[#c9bea9] bg-[#eee6d7] shadow-inner sm:size-4"
          />
        ))}
      </div>

      <div className="relative z-10 px-5 pb-12 pl-[62px] pt-8 sm:px-12 sm:pb-16 sm:pl-[100px] sm:pt-12">
        <div className="mb-8 border-b-2 border-dashed border-[#c8bba2] pb-5 text-center">
          <div className="mb-3 text-xs font-medium text-[#8a8171] sm:text-sm">
            دفتر الشرح والملاحظات
          </div>
          <div className="font-board text-lg font-bold leading-9 text-[#476b68] sm:text-2xl">
            {lesson.title}
          </div>
        </div>

        <div className="mb-8 flex justify-center">
          <div className="relative max-w-full border-2 border-[#a97869] bg-[#fff9eb] px-5 py-3 text-center shadow-[2px_3px_0px_rgba(169,120,105,0.15)] sm:px-9">
            <span className="absolute -left-2 -top-2 size-4 rotate-12 border border-[#a97869] bg-[#f4e6ce]" />
            <span className="absolute -bottom-2 -right-2 size-4 -rotate-12 border border-[#a97869] bg-[#f4e6ce]" />
            <h2 className="font-board text-xl font-bold leading-relaxed text-[#344c65] sm:text-2xl">
              {point.title}
            </h2>
          </div>
        </div>

        {showMindmap && (
          <div className="mb-8 border-b-2 border-dashed border-[#c8bba2] pb-5">
            <div className="mb-3 text-center font-board text-lg font-bold text-[#8a6652]">
              خريطة الموضوع وفروعه
            </div>
            <NotebookDiagram diagram={point.diagram} />
          </div>
        )}

        <div className="space-y-7">
          {point.cues.map((cue, index) => {
            const isCurrent = index === cueIndex;
            const isVisible = index <= cueIndex;

            if (!isVisible) return null;

            const progress = isCurrent ? writingProgress : 1;
            const words = cue.text.trim().split(/\s+/).filter(Boolean);
            const visibleCount = Math.ceil(words.length * progress);
            const visibleText = words.slice(0, visibleCount).join(" ");

            if (!visibleText) return null;

            const style =
              cue.tone === "example"
                ? {
                    marker: "#b17a3e",
                    background: "rgba(248,239,220,0.65)",
                    label: "مثال",
                  }
                : cue.tone === "formula"
                  ? {
                      marker: "#527b91",
                      background: "rgba(229,239,244,0.65)",
                      label: "قاعدة أو معادلة",
                    }
                  : cue.tone === "idea"
                    ? {
                        marker: "#477e75",
                        background: "rgba(231,241,232,0.55)",
                        label: "الفكرة",
                      }
                    : {
                        marker: "#8a806e",
                        background: "transparent",
                        label: "",
                      };

            return (
              <section
                key={`${index}-${cue.text}`}
                className="relative rounded-sm px-2 py-2 sm:px-4"
                style={{
                  backgroundColor: style.background,
                  borderRight: `3px solid ${style.marker}`,
                }}
              >
                {style.label && (
                  <div
                    className="mb-2 inline-block border-b border-dashed px-1 pb-1 font-sans text-xs font-bold"
                    style={{ color: style.marker }}
                  >
                    {style.label}
                  </div>
                )}

                <p className="whitespace-pre-wrap break-words text-right font-board text-[19px] leading-[2.05] text-[#303a3b] sm:text-[23px] sm:leading-[2.05]">
                  {visibleText}
                  {isCurrent && writingProgress < 1 && (
                    <span className="mr-1 inline-block h-5 w-[2px] animate-pulse bg-[#477e75] align-middle" />
                  )}
                </p>
              </section>
            );
          })}
        </div>

        {showDiagram && !showMindmap && point.diagram.kind !== "none" && (
          <div className="mt-8 border-t-2 border-dashed border-[#c8bba2] pt-5">
            <div className="mb-3 text-center font-board text-lg font-bold text-[#8a6652]">
              لنرتب الفكرة بصريًا
            </div>
            <NotebookDiagram diagram={point.diagram} />
          </div>
        )}

        {showDiagram && point.drawing && (
          <NotebookDrawing drawing={point.drawing} />
        )}

        {lastCue && writingProgress >= 1 && (
          <div className="mt-10 border-t border-dashed border-[#c8bba2] pt-4 text-center font-board text-sm text-[#8d8475]">
            نهاية هذه الصفحة من الشرح
          </div>
        )}
      </div>
    </div>
  );
}
