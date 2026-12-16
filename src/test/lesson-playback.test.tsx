import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ analyze: vi.fn(), synthesize: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/lesson.functions", () => ({
  analyzeLessonFile: mocks.analyze,
  synthesizeNarration: mocks.synthesize,
}));
vi.mock("@/components/whiteboard", () => ({ Whiteboard: () => null }));

import { LessonWorkspace } from "@/components/lesson-workspace";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("resumes the selected cue rather than replaying old audio when preparation was paused", async () => {
  const players: FakeAudio[] = [];
  class FakeAudio {
    ended = false;
    paused = true;
    currentTime = 0;
    duration = 10;
    preload = "";
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    play = vi.fn(async () => {
      this.paused = false;
    });
    pause = vi.fn(() => {
      this.paused = true;
    });
    constructor() {
      players.push(this);
    }
  }
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("URL", { createObjectURL: () => "blob:test", revokeObjectURL: () => {} });
  const cue = {
    text: "الماء يتبخر",
    narration: "يتحول الماء إلى بخار بفعل حرارة الشمس.",
    tone: "idea",
  };
  mocks.analyze.mockResolvedValue({
    title: "الماء",
    points: [
      { title: "التبخر", cues: [cue], diagram: { kind: "none", labels: [] } },
      { title: "التكاثف", cues: [cue], diagram: { kind: "none", labels: [] } },
    ],
  });
  let resolveNext!: (value: { audio: string; contentType: string }) => void;
  const nextAudio = new Promise<{ audio: string; contentType: string }>((resolve) => {
    resolveNext = resolve;
  });
  mocks.synthesize.mockReset();
  mocks.synthesize
    .mockResolvedValueOnce({ audio: "AA==", contentType: "audio/wav" })
    .mockReturnValue(nextAudio);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LessonWorkspace />
    </QueryClientProvider>,
  );
  fireEvent.change(await screen.findByLabelText("ملف الدرس"), {
    target: { files: [new File(["lesson"], "lesson.png", { type: "image/png" })] },
  });
  fireEvent.click(await screen.findByRole("button", { name: "تشغيل" }));
  await waitFor(() => expect(players).toHaveLength(1));
  await screen.findByRole("button", { name: "إيقاف" });
  fireEvent.click(screen.getByRole("button", { name: "التالي" }));
  fireEvent.click(screen.getByRole("button", { name: "إيقاف" }));
  fireEvent.click(screen.getByRole("button", { name: "استكمال" }));
  expect(players[0]?.play).toHaveBeenCalledTimes(1);
  resolveNext({ audio: "AA==", contentType: "audio/wav" });
  await waitFor(() => expect(players).toHaveLength(2));
  expect(players[1]?.play).toHaveBeenCalledTimes(1);
});

it("shows the credit remedy instead of blaming the uploaded file", async () => {
  const error = "توقف الذكاء الاصطناعي لعدم توفر رصيد. راجع رصيد Lovable قبل إعادة المحاولة.";
  mocks.analyze.mockResolvedValue({ error });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LessonWorkspace />
    </QueryClientProvider>,
  );
  fireEvent.change(await screen.findByLabelText("ملف الدرس"), {
    target: { files: [new File(["lesson"], "lesson.pdf", { type: "application/pdf" })] },
  });
  expect(await screen.findByRole("alert")).toHaveTextContent(error);
});
