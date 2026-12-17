
import { useEffect, useRef, useState } from "react";
import type { Lesson, LessonDiagram, LessonPoint } from "@/lib/lesson";

interface WhiteboardProps {
  lesson: Lesson;
  pointIndex: number;
  cueIndex: number;
  cueProgress: number;
}

function splitBoardLine(text: string, limit = 48): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    if (line && line.length + word.length + 1 > limit) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }

  if (line) lines.push(line);
  return lines;
}

function Diagram({
  diagram,
  progress,
}: {
  diagram: LessonDiagram;
  progress: number;
}) {
  if (diagram.kind === "none" || diagram.labels.length === 0 || progress <= 0) {
    return null;
  }

  const labels = diagram.labels.slice(0, 4);
  const opacity = Math.min(1, progress * 2);
  const commonText = "fill-ink font-board text-[24px]";

  if (diagram.kind === "compare" && labels.length >= 2) {
    return (
      <g opacity={opacity}>
        <rect
          x="660"
          y="500"
          width="430"
          height="125"
          rx="24"
          className="fill-secondary stroke-border"
          strokeWidth="3"
        />
        <rect
          x="110"
          y="500"
          width="430"
          height="125"
          rx="24"
          className="fill-accent-soft stroke-border"
          strokeWidth="3"
        />
        <text x="875" y="574" textAnchor="middle" className={commonText}>
          {labels[0]}
        </text>
        <text x="325" y="574" textAnchor="middle" className={commonText}>
          {labels[1]}
        </text>
        <text
          x="600"
          y="580"
          textAnchor="middle"
          className="fill-muted-foreground font-sans text-[22px]"
        >
          مقابل
        </text>
      </g>
    );
  }

  if (diagram.kind === "cycle" && labels.length >= 3) {
    const positions = [
      { x: 850, y: 535 },
      { x: 600, y: 625 },
      { x: 350, y: 535 },
      { x: 600, y: 490 },
    ];

    return (
      <g opacity={opacity}>
        <path
          d="M790 555 Q710 640 625 625 M555 620 Q430 620 395 555 M395 505 Q520 440 760 500"
          className="fill-none stroke-primary"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="9 13"
        />
        {labels.map((label, index) => {
          const position = positions[index] ?? positions[0]!;

          return (
            <g key={`${label}-${index}`}>
              <rect
                x={position.x - 115}
                y={position.y - 36}
                width="230"
                height="72"
                rx="36"
                className="fill-secondary stroke-primary"
                strokeWidth="3"
              />
              <text
                x={position.x}
                y={position.y + 9}
                textAnchor="middle"
                className={commonText}
              >
                {label}
              </text>
            </g>
          );
        })}
      </g>
    );
  }

  const width = Math.min(270, 940 / labels.length - 25);

  return (
    <g opacity={opacity}>
      {labels.map((label, index) => {
        const x = 1080 - index * (980 / labels.length) - width;
        const center = x + width / 2;

        return (
          <g key={`${label}-${index}`}>
            <rect
              x={x}
              y="510"
              width={width}
              height="100"
              rx="22"
              className="fill-secondary stroke-primary"
              strokeWidth="3"
            />
            <text
              x={center}
              y="570"
              textAnchor="middle"
              className={commonText}
            >
              {label}
            </text>
            {index < labels.length - 1 ? (
              <path
                d={`M ${x - 12} 560 L ${x - 48} 560 M ${x - 48} 560 l 14 -10 M ${x - 48} 560 l 14 10`}
                className="fill-none stroke-marker"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

export function Whiteboard({
  lesson,
  pointIndex,
  cueIndex,
  cueProgress,
}: WhiteboardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [compact, setCompact] = useState(false);
  const [writingProgress, setWritingProgress] = useState(0);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const observer = new ResizeObserver(([entry]) => {
      if (entry) setCompact(entry.contentRect.width < 640);
    });

    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const point: LessonPoint | undefined = lesson.points[pointIndex];
  const currentCue = point?.cues[cueIndex];
  const currentText = currentCue?.text ?? "";

  // إظهار الكلمات تدريجيًا بسرعة مناسبة للقراءة.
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

    // نحو 450 مللي ثانية لكل كلمة، مع حد أدنى وأقصى.
    const duration = Math.min(
      18000,
      Math.max(3500, words.length * 450),
    );

    const animate = (timestamp: number) => {
      if (cancelled) return;

      if (!startTime) startTime = timestamp;

      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / duration);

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

  const lastCueIndex = point.cues.length - 1;
  const diagramProgress =
    cueIndex === lastCueIndex ? cueProgress : 0;

  return (
    <svg
      ref={svgRef}
      direction="ltr"
      viewBox={compact ? "0 0 700 1000" : "0 0 1200 700"}
      className="h-full w-full"
      role="img"
      aria-label={`السبورة: ${point.title}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <filter id="soft-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012"
            numOctaves="1"
            seed="8"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="0.65"
          />
        </filter>
      </defs>

      <text
        x={compact ? 650 : 1120}
        y="62"
        textAnchor="end"
        className="fill-muted-foreground font-sans text-[21px]"
      >
        {splitBoardLine(lesson.title, compact ? 42 : 80).map(
          (line, index) => (
            <tspan
              key={index}
              x={compact ? 650 : 1120}
              dy={index ? 27 : 0}
            >
              {line}
            </tspan>
          ),
        )}
      </text>

      <text
        x={compact ? 650 : 1120}
        y="140"
        textAnchor="end"
        className={`fill-ink font-board font-bold ${
          compact ? "text-[38px]" : "text-[46px]"
        }`}
      >
        {splitBoardLine(point.title, compact ? 28 : 60).map(
          (line, index) => (
            <tspan
              key={index}
              x={compact ? 650 : 1120}
              dy={index ? 44 : 0}
            >
              {line}
            </tspan>
          ),
        )}
      </text>

      <path
        d={
          compact
            ? "M650 210 Q450 218 270 211"
            : "M1120 160 C960 153 820 168 720 159"
        }
        className="fill-none stroke-marker"
        strokeWidth="7"
        strokeLinecap="round"
        filter="url(#soft-ink)"
      />

      {point.cues.map((cue, index) => {
        const progress =
          index < cueIndex
            ? 1
            : index === cueIndex
              ? writingProgress
              : 0;

        const words = cue.text.trim().split(/\s+/).filter(Boolean);
        const visibleCount = Math.ceil(words.length * progress);
        const visibleText = words.slice(0, visibleCount).join(" ");

        if (!visibleText) return null;

        const y = compact ? 270 + index * 130 : 220 + index * 78;
        const lines = splitBoardLine(visibleText, compact ? 28 : 48);
        const right = compact ? 615 : 1085;

        const colorClass =
          cue.tone === "example"
            ? "fill-marker-warm"
            : cue.tone === "formula"
              ? "fill-primary"
              : "fill-ink";

        return (
          <g key={`${index}-${cue.text}`}>
            <circle
              cx={compact ? 650 : 1118}
              cy={y - 10}
              r={7}
              className="fill-marker"
            />

            <text
              x={right}
              y={y}
              textAnchor="end"
              className={`${colorClass} font-board text-[32px]`}
            >
              {lines.map((line, lineIndex) => (
                <tspan
                  key={lineIndex}
                  x={right}
                  dy={lineIndex ? 37 : 0}
                >
                  {line}
                </tspan>
              ))}
            </text>

            {cue.tone === "formula" ? (
              <path
                d={`M${right} ${y + lines.length * 37 - 12} L ${
                  right - 500 * progress
                } ${y + lines.length * 37 - 12}`}
                className="fill-none stroke-primary-soft"
                strokeWidth="5"
                strokeLinecap="round"
              />
            ) : null}
          </g>
        );
      })}

      <g transform={compact ? "translate(0 490) scale(0.58)" : undefined}>
        <Diagram
          diagram={point.diagram}
          progress={diagramProgress}
        />
      </g>
    </svg>
  );
}
