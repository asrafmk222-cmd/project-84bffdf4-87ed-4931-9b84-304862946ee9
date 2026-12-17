import { GatewayError, generateSpeech } from "@lovable.dev/ai-gateway";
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

const lessonPrompt = `أنت معلم خبير ومصمم سبورة تعليمية.

حوّل نص الدرس إلى شرح تعليمي واضح ومنظم باللغة العربية السهلة.

قواعد الشرح:
- اشرح المفاهيم بوضوح، ولا تكتفِ بالعناوين.
- ابدأ بالأساسيات ثم انتقل إلى التفاصيل.
- استخدم أمثلة عند الحاجة.
- تجنب الحشو والتكرار.
- اعتمد على النص المرسل ولا تخترع معلومات.
- حافظ على الرموز والقوانين والوحدات العلمية.

تنظيم الدرس:
- أنشئ 3 محاور بالضبط.
- يجب أن يحتوي كل محور على فقرتين بالضبط.
- لا تترك أي محور دون فقرتين.
- كل فقرة تشرح فكرة واحدة بوضوح.
- اجعل الفقرة مختصرة ومفيدة، من جملة إلى ثلاث جمل.
- لا يتجاوز text أو narration مقدار 900 حرف.
- انسخ text حرفيًا إلى narration.
- استخدم idea للفكرة الأساسية، وdetail للتفاصيل، وexample للأمثلة، وformula للقوانين.

الرسومات:
- اختر النوع المناسب: none أو flow أو compare أو cycle أو mindmap أو table.
- استخدم labels لتوضيح الرسم.
- استخدم headers وrows عند اختيار table.
- لا تضف رسومات للزينة.

أعد JSON صالحًا فقط، وفق البنية التالية:
{
  "title": "عنوان الدرس",
  "points": [
    {
      "title": "عنوان المحور",
      "cues": [
        {
          "text": "الشرح الأول",
          "narration": "الشرح الأول نفسه حرفيًا",
          "tone": "idea"
        },
        {
          "text": "الشرح الثاني",
          "narration": "الشرح الثاني نفسه حرفيًا",
          "tone": "detail"
        }
      ],
      "diagram": {
        "kind": "mindmap",
        "labels": ["المفهوم الرئيسي", "الفرع الأول"],
        "headers": [],
        "rows": []
      }
    }
  ]
}

تأكد من وجود 3 محاور، وفقرتين في كل محور، ومن تطابق narration مع text حرفيًا. لا تكتب أي شيء خارج JSON.`;

async function askGroq(content: string): Promise<Lesson> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing.");
  }

  let response: Response | null = null;

  // إعادة المحاولة عند بلوغ حد الاستخدام المؤقت في Groq.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    response = await fetch(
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
          temperature: 0.25,
          max_completion_tokens: 900,
        }),
      },
    );

    if (response.ok) {
      break;
    }

    const details = await response.text();

    console.error(
      "Groq request failed:",
      response.status,
      details.slice(0, 1000),
    );

    if (response.status !== 429) {
      throw new Error(`Groq request failed: ${response.status}`);
    }

    if (attempt === 2) {
      throw new Error(
        "وصل التطبيق إلى حد الاستخدام المؤقت. انتظر قليلًا ثم أعد المحاولة.",
      );
    }

    const retryMatch = details.match(/try again in ([0-9.]+)s/i);
    const retryAfterHeader = Number(response.headers.get("retry-after"));
    const providerWait = retryMatch ? Number(retryMatch[1]) : 0;

    const waitSeconds =
      Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
        ? retryAfterHeader
        : providerWait > 0
          ? providerWait
          : 5;

    if (waitSeconds > 60) {
      throw new Error(
        "الخدمة مشغولة حاليًا. انتظر دقيقة ثم أعد المحاولة.",
      );
    }

    const waitMs = Math.max(
      2000,
      Math.ceil(waitSeconds * 1000) + 1000,
    );

    console.warn(
      `Groq rate limit reached. Waiting ${Math.ceil(waitMs / 1000)} seconds before retry.`,
    );

    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }

  if (!response?.ok) {
    throw new Error("تعذّر إكمال تحليل الدرس.");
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

  const parsed = JSON.parse(output);

  // إضافة مخطط افتراضي إذا نسي النموذج إنشاء مخطط لأحد المحاور.
  if (Array.isArray(parsed.points)) {
    for (const point of parsed.points) {
      if (!point || typeof point !== "object") {
        continue;
      }

      if (
        !point.diagram ||
        typeof point.diagram !== "object" ||
        Array.isArray(point.diagram)
      ) {
        point.diagram = {
          kind: "none",
          labels: [],
          headers: [],
          rows: [],
        };
      }
    }
  }

  // معالجة المحور الذي يعيد فقرة واحدة تحتوي على أكثر من جملة.
  // نقسم الفقرة إلى فقرتين دون اختراع معلومات جديدة.
  if (Array.isArray(parsed.points)) {
    for (const point of parsed.points) {
      if (
        !point ||
        typeof point !== "object" ||
        !Array.isArray(point.cues) ||
        point.cues.length !== 1
      ) {
        continue;
      }

      const cue = point.cues[0];

      if (
        !cue ||
        typeof cue.text !== "string" ||
        typeof cue.narration !== "string" ||
        cue.text !== cue.narration
      ) {
        continue;
      }

      const sentences = cue.text
        .match(/[^.!؟]+[.!؟]?/gu)
        ?.map((sentence: string) => sentence.trim())
        .filter((sentence: string) => sentence.length >= 8);

      if (sentences && sentences.length >= 2) {
        const middle = Math.ceil(sentences.length / 2);
        const firstText = sentences.slice(0, middle).join(" ");
        const secondText = sentences.slice(middle).join(" ");

        if (
          firstText.length <= 900 &&
          secondText.length >= 8 &&
          secondText.length <= 900
        ) {
          point.cues = [
            {
              text: firstText,
              narration: firstText,
              tone: cue.tone,
            },
            {
              text: secondText,
              narration: secondText,
              tone: cue.tone,
            },
          ];
        }
      }
    }
  }

  return lessonSchema.parse(parsed);
}

export async function explainLessonText(text: string): Promise<Lesson> {
  try {
    if (text.trim().length < 40) {
      throw new Error("نص الدرس قصير جدًا.");
    }

    return await askGroq(
      "هذا نص الدرس المطلوب تدريسه. اشرحه وفق جميع التعليمات مع الحفاظ على الدقة العلمية:\n\n" +
        text.slice(0, 30000),
    );
  } catch (error) {
    console.error("Lesson analysis failed:", error);

    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error("استغرق تحليل الدرس وقتًا طويلًا. حاول مجددًا.");
    }

    throw new Error(
      error instanceof Error ? error.message : "تعذّر تحليل الدرس.",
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
    for (let index = 0; index < text.length; index += 1) {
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
    throw serviceError(error, "تعذّر تجهيز الصوت لهذه الجملة.");
  }
}
