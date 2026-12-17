
import { GatewayError, generateSpeech } from "@lovable.dev/ai-gateway";
import { extractText } from "unpdf";
import { lessonSchema, type Lesson } from "./lesson";

export const creditErrorMessage =
  "تعذّر تجهيز الصوت. تحقق من إعداد خدمة الصوت.";

function serviceError(error: unknown, fallback: string): Error {
  return new Error(
    error instanceof GatewayError && error.httpStatus === 402
      ? creditErrorMessage
      : fallback,
  );
}

const lessonPrompt = `أنت معلم خبير ومصمم شرح سبوري.
حوّل محتوى الدرس إلى شرح عربي واضح ومتدرج.

أعد JSON فقط بهذه البنية:
{
  "title": "عنوان الدرس",
  "points": [
    {
      "title": "عنوان النقطة",
      "cues": [
        {
          "text": "عبارة قصيرة للسبورة",
          "narration": "شرح عربي واضح ومفيد",
          "tone": "idea"
        }
      ],
      "diagram": {
        "kind": "none",
        "labels": []
      }
    }
  ]
}

الشروط:
- قسّم الدرس إلى 3–5 نقاط مرتبة.
- لكل نقطة لحظتا شرح أو ثلاث.
- text عبارة موجزة تظهر على السبورة.
- narration شرح عربي واضح من 12–25 كلمة.
- tone من: idea أو detail أو example أو formula.
- diagram.kind من: none أو flow أو compare أو cycle.
- اشرح الأفكار تدريجيًا كمعلم، مع أمثلة عند الحاجة.
- التزم بمعلومات المصدر، وأضف توضيحات تعليمية أساسية عند الحاجة.
- حافظ على القوانين والرموز والوحدات كما وردت.
- لا تخمّن الرموز غير الواضحة.
- لا تضف اختبارات أو أسئلة.
- أعد JSON صالحًا فقط دون Markdown.`;

type GroqPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

async function askGroq(
  content: string | GroqPart[],
): Promise<Lesson> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing.");
  }

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      signal: AbortSignal.timeout(90000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b",
        messages: [
          { role: "system", content: lessonPrompt },
          { role: "user", content },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
        max_completion_tokens: 3000,
      }),
    },
  );

  if (!response.ok) {
    const details = await response.text();
    console.error(
      "Groq request failed:",
      response.status,
      details.slice(0, 1000),
    );
    throw new Error(`Groq request failed: ${response.status}`);
  }

  const result = (await response.json()) as {
    choices?: Array<{
      message?: { content?: string | null };
    }>;
  };

  const output = result.choices?.[0]?.message?.content;

  if (!output) {
    throw new Error("Groq returned an empty response.");
  }

  return lessonSchema.parse(JSON.parse(output));
}

export async function explainLesson(file: File): Promise<Lesson> {
  try {
    if (file.type === "application/pdf") {
      const bytes = new Uint8Array(await file.arrayBuffer());

      const extracted = await extractText(bytes, {
        mergePages: true,
      });

      const text =
        typeof extracted.text === "string"
          ? extracted.text
          : extracted.text.join("\n");

      if (text.trim().length < 40) {
        throw new Error(
          "لم أجد نصًا قابلًا للاستخراج. قد يكون PDF مصورًا؛ جرّبي رفع صورة واضحة للصفحة.",
        );
      }

      return await askGroq(
        "حلّل نص الدرس التالي وحوّله إلى شرح سبوري:\n\n" +
          text.slice(0, 60000),
      );
    }

    const base64 = Buffer.from(
      await file.arrayBuffer(),
    ).toString("base64");

    return await askGroq([
      {
        type: "text",
        text: "اقرأ الصورة وحلّل الدرس الظاهر فيها وحوّله إلى شرح سبوري.",
      },
      {
        type: "image_url",
        image_url: {
          url: `data:${file.type};base64,${base64}`,
        },
      },
    ]);
  } catch (error) {
    console.error("Lesson analysis failed:", error);

    if (
      error instanceof Error &&
      error.message.startsWith("لم أجد نصًا")
    ) {
      throw error;
    }

    if (
      error instanceof Error &&
      error.name === "TimeoutError"
    ) {
      throw new Error(
        "استغرق تحليل الدرس وقتًا طويلًا. حاول بصورة أصغر أو أوضح.",
      );
    }

    throw new Error(
      "تعذّر تحليل الدرس عبر خدمة الذكاء الاصطناعي. تحقق من إعداد Groq وحاول مجددًا.",
    );
  }
}

function pcmToWav(
  bytes: Uint8Array,
  sampleRate: number,
): Uint8Array {
  const wav = new Uint8Array(44 + bytes.length);
  const view = new DataView(wav.buffer);

  const writeText = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index++) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + bytes.length, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, bytes.length, true);

  wav.set(bytes, 44);
  return wav;
}

export async function synthesizeArabic(text: string) {
  try {
    const audio = await generateSpeech({
      model: "google/gemini-3.8-flash-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text:
                "اقرأ النص التالي بالعربية الفصحى بصوت معلم هادئ وواضح. لا تقرأ هذه التعليمات.\n\n" +
                text,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          languageCode: "ar",
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Sadachbia",
            },
          },
        },
      },
    });

    const bytes = new Uint8Array(await audio.arrayBuffer());
    const isPcm = /pcm|l16/i.test(audio.contentType);
    const rateMatch = /rate=(\d+)/i.exec(audio.contentType);

    const output = isPcm
      ? pcmToWav(bytes, Number(rateMatch?.[1] ?? 24000))
      : bytes;

    return {
      audio: Buffer.from(output).toString("base64"),
      contentType: isPcm
        ? "audio/wav"
        : audio.contentType || "audio/wav",
    };
  } catch (error) {
    console.error("Arabic narration failed:", error);
    throw serviceError(
      error,
      "تعذّر تجهيز الصوت لهذه الجملة.",
    );
  }
}
