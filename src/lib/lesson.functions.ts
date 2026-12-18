
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const VOICETUT_URL = "https://ahmedffffff-voicetut-tts.hf.space";

async function generateVoiceTutAudio(text: string) {
  const startResponse = await fetch(
    `${VOICETUT_URL}/gradio_api/call/run_b_oneshot`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: ["Asmaa", text, "العربية (Egyptian)", 48, 2.5, 0.95, true],
      }),
      signal: AbortSignal.timeout(180000),
    },
  );

  if (!startResponse.ok) {
    throw new Error("تعذّر الاتصال بخدمة الصوت المصري.");
  }

  const startResult = (await startResponse.json()) as {
    event_id?: string;
  };

  if (!startResult.event_id) {
    throw new Error("لم تبدأ خدمة الصوت عملية التوليد.");
  }

  const resultResponse = await fetch(
    `${VOICETUT_URL}/gradio_api/call/run_b_oneshot/${startResult.event_id}`,
    { signal: AbortSignal.timeout(180000) },
  );

  if (!resultResponse.ok) {
    throw new Error("تعذّر استلام نتيجة الصوت.");
  }

  const stream = await resultResponse.text();
  const events = stream.split(/\r?\n\r?\n/);

  let outputs: unknown = null;

  for (const block of events) {
    const event = block.match(/^event:\s*(.+)$/m)?.[1]?.trim();
    const data = block.match(/^data:\s*(.+)$/m)?.[1]?.trim();

    if (event === "error") {
      throw new Error(data || "فشل توليد الصوت.");
    }

    if (event === "complete" && data) {
      outputs = JSON.parse(data);
      break;
    }
  }

  if (!Array.isArray(outputs) || !outputs[0]) {
    throw new Error("لم تُرجع خدمة الصوت ملفًا صوتيًا.");
  }

  const audioFile = outputs[0] as {
    path?: string;
    url?: string;
  };

  const audioUrl = audioFile.url
    ? new URL(audioFile.url, VOICETUT_URL).toString()
    : audioFile.path
      ? `${VOICETUT_URL}/gradio_api/file=${audioFile.path}`
      : "";

  if (!audioUrl) {
    throw new Error("رابط الملف الصوتي غير متاح.");
  }

  const audioResponse = await fetch(audioUrl, {
    signal: AbortSignal.timeout(60000),
  });

  if (!audioResponse.ok) {
    throw new Error("تعذّر تحميل الملف الصوتي.");
  }

  const audioBytes = Buffer.from(await audioResponse.arrayBuffer());

  return {
    audio: audioBytes.toString("base64"),
    contentType: audioResponse.headers.get("content-type") || "audio/wav",
  };
}

export const analyzeLessonText = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ text: z.string().min(40).max(30000) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { explainLessonText, creditErrorMessage } = await import(
      "./lesson.server"
    );

    try {
      return await explainLessonText(data.text);
    } catch (error) {
      return {
        error:
          error instanceof Error && error.message === creditErrorMessage
            ? creditErrorMessage
            : "تعذّر تحليل الدرس. حاول مرة أخرى.",
      };
    }
  });

export const synthesizeNarration = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ text: z.string().min(8).max(600) }).parse(input),
  )
  .handler(async ({ data }) => {
    try {
      return await generateVoiceTutAudio(data.text);
    } catch (error) {
      console.error("VoiceTut narration failed:", error);

      return {
        error:
          error instanceof Error
            ? error.message
            : "تعذّر تجهيز الصوت المصري الآن.",
      };
    }
  });

/**
 * يطلب إعادة شرح نقطة واحدة بطريقة مختلفة.
 */
export const reexplainPoint = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({
      point: z.string().min(20).max(5000),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    try {
      const { reexplainLessonPoint } = await import("./lesson.server");

      return await reexplainLessonPoint(data.point);
    } catch (error) {
      console.error("Point re-explanation failed:", error);

      return {
        error: "تعذّرت إعادة شرح النقطة. حاول مرة أخرى.",
      };
    }
  });
