import type { Lesson, LessonDiagram, LessonPoint } from "@/lib/lesson";

interface WhiteboardProps {
  lesson: Lesson;
  pointIndex: number;
  cueIndex: number;
  cueProgress: number;
}

function splitBoardLine(text: string): [string, string | null] {
  if (text.length <= 48) return [text, null];
  const words = text.split(" ");
  const first: string[] = [];
  let length = 0;
  for (const word of words) {
    if (length + word.length + 1 > 48 && first.length > 0) break;
    first.push(word);
    length += word.length + 1;
  }
  return [first.join(" "), words.slice(first.length).join(" ") || null];
}

function Diagram({ diagram, progress }: { diagram: LessonDiagram; progress: number }) {
  if (diagram.kind === "none" || diagram.labels.length === 0 || progress <= 0) return null;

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
              <text x={position.x} y={position.y + 9} textAnchor="middle" className={commonText}>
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
            <text x={center} y="570" textAnchor="middle" className={commonText}>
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

export function Whiteboard({ lesson, pointIndex, cueIndex, cueProgress }: WhiteboardProps) {
  const point: LessonPoint | undefined = lesson.points[pointIndex];
  if (!point) return null;

  const lastCueIndex = point.cues.length - 1;
  const diagramProgress = cueIndex === lastCueIndex ? cueProgress : cueIndex > lastCueIndex ? 1 : 0;

  return (
    <svg
      viewBox="0 0 1200 700"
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
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.65" />
        </filter>
      </defs>

      <text
        x="1120"
        y="62"
        textAnchor="end"
        className="fill-muted-foreground font-sans text-[21px]"
      >
        {lesson.title}
      </text>
      <text x="1120" y="130" textAnchor="end" className="fill-ink font-board text-[46px] font-bold">
        {point.title}
      </text>
      <path
        d="M1120 150 C960 143 820 158 720 149"
        className="fill-none stroke-marker"
        strokeWidth="7"
        strokeLinecap="round"
        filter="url(#soft-ink)"
      />

      {point.cues.map((cue, index) => {
        const progress = index < cueIndex ? 1 : index === cueIndex ? cueProgress : 0;
        if (progress <= 0) return null;
        const y = 205 + index * 78;
        const lines = splitBoardLine(cue.text);
        const clipId = `cue-${pointIndex}-${index}`;
        const colorClass =
          cue.tone === "example"
            ? "fill-marker-warm"
            : cue.tone === "formula"
              ? "fill-primary"
              : "fill-ink";

        return (
          <g key={`${index}-${cue.text}`}>
            <defs>
              <clipPath id={clipId}>
                <rect
                  x={1090 - 1030 * progress}
                  y={y - 48}
                  width={1030 * progress + 40}
                  height="105"
                />
              </clipPath>
            </defs>
            <circle
              cx="1118"
              cy={y - 10}
              r={7 * Math.min(1, progress * 3)}
              className="fill-marker"
            />
            <text
              x="1085"
              y={y}
              textAnchor="end"
              clipPath={`url(#${clipId})`}
              className={`${colorClass} font-board text-[32px]`}
            >
              <tspan x="1085">{lines[0]}</tspan>
              {lines[1] ? (
                <tspan x="1085" dy="37">
                  {lines[1]}
                </tspan>
              ) : null}
            </text>
            {cue.tone === "formula" ? (
              <path
                d={`M1085 ${y + 18} L ${1085 - 500 * progress} ${y + 18}`}
                className="fill-none stroke-primary-soft"
                strokeWidth="5"
                strokeLinecap="round"
              />
            ) : null}
          </g>
        );
      })}

      <Diagram diagram={point.diagram} progress={diagramProgress} />
    </svg>
  );
}
