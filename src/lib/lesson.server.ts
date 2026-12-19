
import { GatewayError, generateSpeech } from "@lovable.dev/ai-gateway";
import {
  lessonChunkSchema,
  lessonSchema,
  type Lesson,
  type LessonChunk,
  type LessonPoint,
} from "./lesson";
import { splitLessonText } from "./lesson-chunks";

export const creditErrorMessage =
  "تعذّر تجهيز الصوت. تحقق من إعداد خدمة الصوت.";

function serviceError(error: unknown, fallback: string): Error {
  return new Error(
    error instanceof GatewayError && error.httpStatus === 402
      ? creditErrorMessage
      : fallback,
  );
}

const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
] as const;

const MAX_COMPLETION_TOKENS = 1400;

const lessonPrompt = `
أنت معلم خصوصي تشرح لطالب مبتدئ بوضوح وتدرج.

مهمتك بناء الفهم دون اختصار مخل.

قواعد الشرح:
- ابدأ من الأساس اللازم لفهم الفكرة.
- انتقل من السهل إلى الأصعب.
- اشرح المعنى وكيف يحدث ولماذا.
- فسّر المصطلحات الصعبة.
- استخدم أمثلة عندما تفيد الفهم.
- لا تحذف التعريفات والأسباب والنتائج والشروط والاستثناءات المهمة.
- لا تخترع معلومات أو أرقامًا.
- استخدم لغة طبيعية واضحة.
- تجنب التكرار والحشو.
- اختر المخطط المناسب: mindmap أو flow أو compare أو cycle أو table أو none.
- إذا كانت المادة إنجليزية، قدم أمثلة إنجليزية مع ترجمتها.
- في الرياضيات والعلوم، وضح الرموز والقوانين والوحدات.

الرسم داخل السبورة:
- افحص محتوى الجزء بحثًا عن أي شكل أو رسم علمي أو جهاز أو تركيب أو نموذج هندسي يستحق الرسم.
- إذا احتاج الشرح إلى رسم، أنشئ خاصية drawing داخل المجموعة.
- لا تنشئ رسمًا لمجرد الزينة؛ يجب أن يخدم فهم الدرس.
- ارسم الشكل من عناصر هندسية فعلية، وليس وصفًا نصيًا أو رابط صورة.
- اجعل الرسم مبسطًا وواضحًا ودقيقًا علميًا.
- أضف التسميات النصية للأجزاء المهمة باستخدام عناصر text.
- استخدم line للخطوط، circle للدوائر، rect للمستطيلات، path للمسارات، وtext للتسميات.
- إحداثيات الرسم ضمن مساحة من 0 إلى 1000 أفقيًا ورأسيًا.
- اجعل الرسم متوازنًا ومناسبًا للعرض داخل السبورة.
- رتّب العناصر بالترتيب الذي ينبغي أن يرسمها المعلم.
- لا تضف drawing إذا لم يحتج الجزء إلى رسم.
- لا تضع الرسم في diagram؛ الرسم الهندسي يكون داخل drawing.

مهم:
هذا الجزء مقتطف من درس أطول.
- اشرح المعلومات الموجودة في هذا الجزء فقط.
- لا تفترض وجود الأجزاء السابقة.
- لا تكتب مقدمة عامة طويلة.
- لا تكرر معلومات لا يضيفها هذا الجزء.
- لا تكتب عبارات مثل الجزء الأول أو الجزء الثاني.
- أنشئ من مجموعة واحدة إلى ثلاث مجموعات تعليمية حسب محتوى الجزء.
- لا تضف مجموعة لمجرد إكمال العدد.
- اجعل لكل مجموعة بطاقة واحدة واضحة ومفيدة.
- اجعل الشرح مركزًا دون حذف الفكرة الأساسية.

بنية البطاقة:
- text: شرح واضح ومفيد من 8 إلى 350 حرفًا.
- narration: انسخ text نفسه حرفيًا.
- tone: idea أو detail أو example أو formula.

بنية المجموعة:
- title: عنوان موضوعي.
- cues: بطاقة واحدة.
- diagram: مخطط واحد.
- drawing: خاصية اختيارية عند وجود رسم مفيد.

بنية diagram:
- kind: none أو flow أو compare أو cycle أو mindmap أو table.
- labels: حتى 12 عنصرًا.
- headers: حتى 4 عناصر.
- rows: حتى 8 صفوف، وفي كل صف حتى 4 عناصر.

بنية drawing:
- title: اسم الرسم.
- elements: قائمة من عناصر الرسم.
- line يحتاج x وy وx2 وy2.
- circle يحتاج x وy وradius.
- rect يحتاج x وy وwidth وheight.
- path يحتاج d.
- text يحتاج x وy وtext.
- لا تستخدم خصائص غير موجودة في هذه البنية.
- اجعل عدد عناصر الرسم مناسبًا، ولا تتجاوز 50 عنصرًا.
- لا تستخدم إحداثيات سالبة أو أكبر من 1000.

أعد JSON صالحًا فقط، دون Markdown أو أي كلام خارج JSON.

مثال للبنية المطلوبة:
{
  "title": "عنوان الدرس",
  "points": [
    {
      "title": "عنوان المجموعة",
      "cues": [
        {
          "text": "شرح الفكرة",
          "narration": "شرح الفكرة",
          "tone": "idea"
        }
      ],
      "diagram": {
        "kind": "none",
        "labels": [],
        "headers": [],
        "rows": []
      },
      "drawing": {
        "title": "رسم توضيحي",
        "elements": [
          {
            "kind": "line",
            "x": 100,
            "y": 200,
            "x2": 500,
            "y2": 200
          },
          {
            "kind": "circle",
            "x": 300,
            "y": 400,
            "radius": 80
          },
          {
            "kind": "text",
            "x": 300,
            "y": 550,
            "text": "اسم الجزء"
          }
        ]
      }
    }
  ]
}

drawing خاصية اختيارية؛ احذفها تمامًا إذا لم يحتج الشرح إلى رسم، ولا تستخدم null.
`;

function normalizeChunk(parsed: any): LessonChunk {
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.points)) {
    throw new Error("استجابة الجزء لا تحتوي على مجموعات تعليمية.");
  }

  for (const point of parsed.points) {
    if (!point || typeof point !== "object") continue;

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

    if (!Array.isArray(point.diagram.labels)) {
      point.diagram.labels = [];
    }

    if (!Array.isArray(point.diagram.headers)) {
      point.diagram.headers = [];
    }

    if (!Array.isArray(point.diagram.rows)) {
      point.diagram.rows = [];
    }

    if (Array.isArray(point.cues)) {
      for (const cue of point.cues) {
        if (!cue || typeof cue !== "object") continue;

        delete cue.heading;

        if (cue.tone === "definition") {
          cue.tone = "detail";
        }

        if (
          !["idea", "detail", "example", "formula"].includes(cue.tone)
        ) {
          cue.tone = "idea";
        }

        if (typeof cue.text === "string") {
          cue.narration = cue.text;
        }
      }
    }

    // لا نحذف drawing؛ يتم التحقق منها بواسطة lessonChunkSchema.
    // إذا لم توجد رسمة، تبقى الخاصية اختيارية.
  }

  return lessonChunkSchema.parse(parsed);
}

function shouldFallback(status: number): boolean {
  return (
    status === 408 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  );
}

function getWaitTime(details: string, response: Response): number {
  const retryAfter = Number(response.headers.get("retry-after"));

  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    return Math.ceil(retryAfter * 1000) + 1000;
  }

  const match = details.match(/try again in ([0-9.]+)s/i);

  if (match) {
    const seconds = Number(match[1]);

    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.ceil(seconds * 1000) + 1000;
    }
  }

  return 30000;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function askGroq(
  content: string,
  systemPrompt: string,
  temperature = 0.25,
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing.");
  }

  const failures: string[] = [];

  for (const model of GROQ_MODELS) {
    try {
      console.log(`Trying Groq model: ${model}`);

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
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content },
            ],
            response_format: { type: "json_object" },
            temperature,
            reasoning_effort: "low",
            include_reasoning: false,
            max_completion_tokens: MAX_COMPLETION_TOKENS,
          }),
        },
      );

      if (!response.ok) {
        const details = await response.text();

        console.error(
          `Groq ${model} failed:`,
          response.status,
          details.slice(0, 1000),
        );

        if (response.status === 413) {
          throw new Error(
            "حجم الطلب أكبر من الحد المسموح. يجب تقسيم النص إلى أجزاء أصغر.",
          );
        }

        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "تعذّر التحقق من مفتاح Groq API. تحقق من إعداد المفتاح.",
          );
        }

        if (!shouldFallback(response.status)) {
          throw new Error(
            `تعذّر تنفيذ الطلب. رمز الخطأ: ${response.status}`,
          );
        }

        failures.push(`${model}: HTTP ${response.status}`);

        if (response.status === 429) {
          const waitMs = getWaitTime(details, response);

          if (waitMs > 90000) {
            throw new Error(
              "وصل التطبيق إلى حد الاستخدام. حاول مجددًا بعد قليل.",
            );
          }

          console.log(`Rate limit reached. Waiting ${waitMs}ms.`);
          await wait(waitMs);
        }

        continue;
      }

      const result = (await response.json()) as {
        choices?: Array<{
          finish_reason?: string | null;
          message?: {
            content?: string | null;
          };
        }>;
      };

      const choice = result.choices?.[0];
      const output = choice?.message?.content;

      if (choice?.finish_reason === "length") {
        throw new Error(
          "انتهى حد الإخراج قبل اكتمال الشرح. قلّل حجم الجزء وأعد المحاولة.",
        );
      }

      if (!output) {
        failures.push(`${model}: empty response`);
        continue;
      }

      console.log(`Groq succeeded with model: ${model}`);
      return output;
    } catch (error) {
      if (
        error instanceof Error &&
        !["TimeoutError", "AbortError", "TypeError"].includes(error.name)
      ) {
        throw error;
      }

      console.error(`Groq ${model} connection error:`, error);

      failures.push(
        `${model}: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }

  console.error("All Groq models failed:", failures);

  throw new Error(
    "تعذّر الاتصال بنماذج الذكاء الاصطناعي حاليًا. حاول مجددًا بعد قليل.",
  );
}

async function analyzeLessonChunk(content: string): Promise<LessonChunk> {
  const output = await askGroq(content, lessonPrompt, 0.25);

  try {
    return normalizeChunk(JSON.parse(output));
  } catch (error) {
    console.error("Lesson chunk validation failed:", error);

    if (error instanceof Error && error.message.includes("حد الإخراج")) {
      throw error;
    }

    throw new Error(
      "وصل رد غير مكتمل أو غير صالح من نموذج الذكاء الاصطناعي.",
    );
  }
}

export async function explainLessonText(text: string): Promise<Lesson> {
  try {
    const cleanedText = text.trim();

    if (cleanedText.length < 40) {
      throw new Error("نص الدرس قصير جدًا.");
    }

    if (cleanedText.length > 30000) {
      throw new Error(
        "الدرس أطول من الحد المسموح. قسّمه إلى أجزاء أصغر.",
      );
    }

    const chunks = splitLessonText(cleanedText);

    if (chunks.length === 0) {
      throw new Error("لم يتم العثور على نص صالح للتحليل.");
    }

    const allPoints: LessonPoint[] = [];
    let lessonTitle = "";

    for (let index = 0; index < chunks.length; index += 1) {
      console.log(
        `Analyzing lesson chunk ${index + 1} of ${chunks.length}`,
      );

      const chunkLesson = await analyzeLessonChunk(
        `هذا نص الدرس المطلوب شرحه:\n\n${chunks[index]}`,
      );

      if (!lessonTitle && chunkLesson.title) {
        lessonTitle = chunkLesson.title;
      }

      allPoints.push(...chunkLesson.points);

      if (allPoints.length > 35) {
        throw new Error(
          "نتج عن الدرس عدد كبير جدًا من المجموعات. قسّم الدرس إلى درسين.",
        );
      }
    }

    const finalLesson = lessonSchema.parse({
      title: lessonTitle || "الدرس",
      points: allPoints,
    });

    console.log(
      `Lesson analysis completed: ${chunks.length} chunks, ${finalLesson.points.length} teaching groups.`,
    );

    return finalLesson;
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

export async function reexplainLessonPoint(
  pointJson: string,
): Promise<LessonPoint> {
  try {
    const pointSchema = lessonSchema.shape.points.element;
    const originalPoint = pointSchema.parse(JSON.parse(pointJson));

    const reexplainPrompt = `
أنت معلم خصوصي ممتاز. الطالب لم يفهم الشرح السابق.

أعد شرح الفكرة نفسها بطريقة مختلفة:
- ابدأ من أبسط أساس تحتاجه الفكرة.
- استخدم تشبيهًا أو موقفًا حياتيًا عند الحاجة.
- قسّم الفكرة الصعبة إلى خطوات صغيرة.
- أضف مثالًا جديدًا.
- اشرح لماذا وكيف، وحافظ على دقة المعلومات.
- لا تنتقل إلى موضوع جديد.
- أعد JSON فقط.
- استخدم بطاقة واحدة أو بطاقتين.
- narration يجب أن يطابق text حرفيًا.
- tone يجب أن يكون idea أو detail أو example أو formula.

الرسم:
- احتفظ بالرسم السابق إذا كان مناسبًا للفكرة.
- إذا احتاج الشرح الجديد إلى رسم ولم يكن هناك رسم مناسب، أنشئ drawing.
- استخدم عناصر هندسية فعلية: line أو circle أو rect أو path أو text.
- الإحداثيات من 0 إلى 1000.
- لا تنشئ رسومات زخرفية.
- لا تستخدم null؛ احذف drawing إذا لم تكن هناك حاجة إليه.

بنية JSON:
{
  "title": "عنوان النقطة",
  "cues": [
    {
      "text": "الشرح الجديد",
      "narration": "النص نفسه حرفيًا",
      "tone": "idea"
    }
  ],
  "diagram": {
    "kind": "none",
    "labels": [],
    "headers": [],
    "rows": []
  },
  "drawing": {
    "title": "اسم الرسم",
    "elements": [
      {
        "kind": "line",
        "x": 100,
        "y": 100,
        "x2": 400,
        "y2": 400
      }
    ]
  }
}
`;

    const output = await askGroq(
      "أعد شرح هذه النقطة بطريقة تعليمية مختلفة:\n\n" +
        JSON.stringify(originalPoint),
      reexplainPrompt,
      0.65,
    );

    const parsed = JSON.parse(output);

    if (
      parsed &&
      typeof parsed === "object" &&
      Array.isArray(parsed.cues)
    ) {
      for (const cue of parsed.cues) {
        if (!cue || typeof cue !== "object") continue;

        delete cue.heading;

        if (cue.tone === "definition") {
          cue.tone = "detail";
        }

        if (
          !["idea", "detail", "example", "formula"].includes(cue.tone)
        ) {
          cue.tone = "idea";
        }

        if (typeof cue.text === "string") {
          cue.narration = cue.text;
        }
      }
    }

    if (
      !parsed.diagram ||
      typeof parsed.diagram !== "object" ||
      Array.isArray(parsed.diagram)
    ) {
      parsed.diagram = {
        kind: "none",
        labels: [],
        headers: [],
        rows: [],
      };
    }

    if (!Array.isArray(parsed.diagram.labels)) {
      parsed.diagram.labels = [];
    }

    if (!Array.isArray(parsed.diagram.headers)) {
      parsed.diagram.headers = [];
    }

    if (!Array.isArray(parsed.diagram.rows)) {
      parsed.diagram.rows = [];
    }

    return pointSchema.parse(parsed);
  } catch (error) {
    console.error("Point re-explanation error:", error);

    throw new Error(
      error instanceof Error
        ? error.message
        : "تعذّرت إعادة شرح النقطة.",
    );
  }
}
