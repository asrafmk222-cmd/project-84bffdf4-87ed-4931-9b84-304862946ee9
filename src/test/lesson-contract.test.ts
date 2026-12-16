import { expect, it, vi } from "vitest";

const gateway = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", async (importOriginal) => {
  const original = await importOriginal<typeof import("@lovable.dev/ai-gateway")>();
  return { ...original, streamResponse: gateway.stream };
});

import { explainLesson } from "@/lib/lesson.server";

it("requests the same diagram label limit that lesson validation accepts", async () => {
  const point = {
    title: "التبخر",
    cues: [
      { text: "الماء يتبخر", narration: "يتحول الماء إلى بخار بفعل حرارة الشمس.", tone: "idea" },
      { text: "يرتفع البخار", narration: "يرتفع بخار الماء إلى الغلاف الجوي.", tone: "detail" },
    ],
    diagram: { kind: "flow", labels: ["ا".repeat(28)] },
  };
  const lesson = { title: "دورة الماء", points: [point, point, point] };
  gateway.stream.mockImplementation(async function* () {
    yield { type: "response.output_text.delta", delta: JSON.stringify(lesson) };
  });
  const file = {
    type: "application/pdf",
    name: "lesson.pdf",
    arrayBuffer: async () => new ArrayBuffer(8),
  };
  await expect(explainLesson(file as File)).resolves.toEqual(lesson);
  expect(gateway.stream.mock.calls[0]?.[0]).toMatchObject({
    text: {
      format: {
        schema: {
          properties: {
            points: {
              items: {
                properties: { diagram: { properties: { labels: { items: { maxLength: 28 } } } } },
              },
            },
          },
        },
      },
    },
  });
});
