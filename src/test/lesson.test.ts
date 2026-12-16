import { describe, expect, it } from "vitest";

import { getNextPosition, getWritingProgress, type Lesson } from "@/lib/lesson";

const lesson: Lesson = {
  title: "الضوء",
  points: [
    {
      title: "خصائص الضوء",
      cues: [
        { text: "الضوء موجة", narration: "الضوء موجة تنتقل في الفراغ.", tone: "idea" },
        { text: "له سرعة ثابتة", narration: "تبلغ سرعة الضوء قيمة ثابتة.", tone: "detail" },
      ],
      diagram: { kind: "none", labels: [] },
    },
    {
      title: "الانعكاس",
      cues: [{ text: "زاوية السقوط", narration: "نقيس زاوية السقوط من العمود.", tone: "idea" }],
      diagram: { kind: "flow", labels: ["سقوط", "انعكاس"] },
    },
  ],
};

describe("lesson sequencing", () => {
  it("moves to the next spoken cue within the same point", () => {
    expect(getNextPosition(lesson, { pointIndex: 0, cueIndex: 0 })).toEqual({
      pointIndex: 0,
      cueIndex: 1,
    });
  });

  it("starts the next point after the final cue", () => {
    expect(getNextPosition(lesson, { pointIndex: 0, cueIndex: 1 })).toEqual({
      pointIndex: 1,
      cueIndex: 0,
    });
  });

  it("stops after the final cue of the lesson", () => {
    expect(getNextPosition(lesson, { pointIndex: 1, cueIndex: 0 })).toBeNull();
  });
});

describe("writing and narration synchronization", () => {
  it("reveals writing gradually with the audio", () => {
    expect(getWritingProgress(4, 10)).toBeCloseTo(0.4878);
  });

  it("finishes the line before the narration ends", () => {
    expect(getWritingProgress(8.2, 10)).toBe(1);
    expect(getWritingProgress(12, 10)).toBe(1);
  });

  it("does not reveal anything before audio metadata is available", () => {
    expect(getWritingProgress(0, 0)).toBe(0);
    expect(getWritingProgress(Number.NaN, 10)).toBe(0);
  });
});
