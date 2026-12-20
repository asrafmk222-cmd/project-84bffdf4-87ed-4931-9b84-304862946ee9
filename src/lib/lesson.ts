
import { z } from "zod";

export const cueSchema = z
  .object({
    text: z.string().min(8).max(900),
    narration: z.string().min(8).max(900),
    tone: z.enum(["idea", "detail", "example", "formula"]),
  })
  .strict();

const drawingElementSchema = z
  .object({
    kind: z.enum([
      "line",
      "circle",
      "ellipse",
      "rect",
      "polygon",
      "path",
      "text",
    ]),
    x: z.number().min(0).max(1000).optional(),
    y: z.number().min(0).max(1000).optional(),
    x2: z.number().min(0).max(1000).optional(),
    y2: z.number().min(0).max(1000).optional(),
    width: z.number().min(0).max(1000).optional(),
    height: z.number().min(0).max(1000).optional(),
    radius: z.number().min(0).max(500).optional(),
    rx: z.number().min(0).max(500).optional(),
    ry: z.number().min(0).max(500).optional(),
    points: z.string().max(3000).optional(),
    d: z.string().max(3000).optional(),
    text: z.string().max(150).optional(),

    stroke: z.string().max(30).optional(),
    fill: z.string().max(30).optional(),
    strokeWidth: z.number().min(0.5).max(20).optional(),
    fontSize: z.number().min(12).max(70).optional(),
    fontWeight: z.enum(["normal", "bold", "600", "700"]).optional(),
    textAnchor: z.enum(["start", "middle", "end"]).optional(),
  })
  .strict()
  .superRefine((element, ctx) => {
    const required: Record<string, string[]> = {
      line: ["x", "y", "x2", "y2"],
      circle: ["x", "y", "radius"],
      ellipse: ["x", "y", "rx", "ry"],
      rect: ["x", "y", "width", "height"],
      polygon: ["points"],
      path: ["d"],
      text: ["x", "y", "text"],
    };

    for (const field of required[element.kind]) {
      if (element[field as keyof typeof element] === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `العنصر ${element.kind} يحتاج إلى ${field}`,
          path: [field],
        });
      }
    }
  });

export const drawingSchema = z
  .object({
    title: z.string().min(2).max(100),
    elements: z.array(drawingElementSchema).min(1).max(120),
  })
  .strict();

export const diagramSchema = z
  .object({
    kind: z.enum([
      "none",
      "flow",
      "compare",
      "cycle",
      "mindmap",
      "table",
    ]),
    labels: z.array(z.string().min(1).max(60)).max(12),
    headers: z.array(z.string().min(1).max(60)).max(4).optional(),
    rows: z
      .array(z.array(z.string().max(100)).max(4))
      .max(8)
      .optional(),
  })
  .strict();

export const lessonPointSchema = z
  .object({
    title: z.string().min(2).max(80),
    cues: z.array(cueSchema).min(1).max(4),
    diagram: diagramSchema,
    drawing: drawingSchema.optional(),
  })
  .strict();

export const lessonChunkSchema = z
  .object({
    title: z.string().min(2).max(100),
    points: z.array(lessonPointSchema).min(1).max(35),
  })
  .strict();

export const lessonSchema = z
  .object({
    title: z.string().min(2).max(100),
    points: z.array(lessonPointSchema).min(3).max(35),
  })
  .strict();

export type LessonCue = z.infer<typeof cueSchema>;
export type LessonDiagram = z.infer<typeof diagramSchema>;
export type LessonDrawing = z.infer<typeof drawingSchema>;
export type LessonDrawingElement = z.infer<typeof drawingElementSchema>;
export type LessonPoint = z.infer<typeof lessonPointSchema>;
export type LessonChunk = z.infer<typeof lessonChunkSchema>;
export type Lesson = z.infer<typeof lessonSchema>;

export interface LessonPosition {
  pointIndex: number;
  cueIndex: number;
}

export function getNextPosition(
  lesson: Lesson,
  position: LessonPosition,
): LessonPosition | null {
  const point = lesson.points[position.pointIndex];

  if (!point) return null;

  if (position.cueIndex + 1 < point.cues.length) {
    return {
      pointIndex: position.pointIndex,
      cueIndex: position.cueIndex + 1,
    };
  }

  if (position.pointIndex + 1 < lesson.points.length) {
    return {
      pointIndex: position.pointIndex + 1,
      cueIndex: 0,
    };
  }

  return null;
}

export function getWritingProgress(
  currentTime: number,
  duration: number,
): number {
  if (
    !Number.isFinite(currentTime) ||
    !Number.isFinite(duration) ||
    duration <= 0
  ) {
    return 0;
  }

  return Math.min(1, Math.max(0, currentTime / (duration * 0.82)));
}

export function getLessonProgress(
  lesson: Lesson,
  position: LessonPosition,
): number {
  const total = lesson.points.reduce(
    (sum, point) => sum + point.cues.length,
    0,
  );

  if (total === 0) return 0;

  let completed = 0;

  for (let index = 0; index < position.pointIndex; index += 1) {
    completed += lesson.points[index]?.cues.length ?? 0;
  }

  completed += position.cueIndex;

  return Math.min(1, completed / total);
}
