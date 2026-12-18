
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

const lessonPrompt = `أنت معلم متمكن، ومهمتك تحويل المادة المرسلة إلى درس مفهوم يُدرَّس على سبورة تعليمية.

هدفك أن يفهم الطالب الفكرة، لا أن يرى ملخصًا سريعًا أو عناوين عامة.

طريقة التدريس:
- اقرأ النص كاملًا أولًا، وحدد موضوعه وأفكاره الأساسية وترتيبها والعلاقات بينها.
- اشرح من الأساس إلى الأكثر تقدمًا، ولا تفترض أن الطالب يعرف المصطلحات.
- لا تختصر الشرح لدرجة إسقاط خطوات الفهم.
- قسّم الدرس إلى 3 إلى 7 محاور حسب محتواه.
- اجعل كل محور يعالج فكرة واحدة مترابطة.
- ضع في كل محور من 2 إلى 4 بطاقات شرح.
- اجعل كل بطاقة تشرح نقطة واحدة، عادةً من جملتين إلى أربع جمل.
- لا تكرر الأفكار ولا تضع عناوين عامة بلا شرح.

التعريفات:
- عندما يظهر مصطلح يحتاج إلى تعريف، اشرح المصطلح بوضوح داخل بطاقة مستقلة.
- ابدأ نص البطاقة باسم المصطلح ثم تعريفه.
- لا تستخدم حقولًا إضافية مثل heading.

الأمثلة:
- أضف أمثلة ملموسة تساعد على الفهم.
- استخدم tone="example" للأمثلة.
- في المسائل الحسابية، اعرض مثالًا محلولًا خطوة بخطوة، واشرح سبب كل خطوة.
- لا تخترع حقائق منسوبة إلى المصدر.
- إذا أنشأت مثالًا افتراضيًا، وضّح أنه مثال توضيحي.

القوانين:
- استخدم tone="formula" للقوانين والمعادلات.
- اكتب القانون بدقة، ثم وضّح معنى الرموز والوحدات وطريقة استخدامه.
- لا تكتفِ بعرض المعادلة دون شرح.

الدقة:
- التزم بالمعلومات الموجودة في النص.
- لا تخمّن المعلومات الناقصة.
- حافظ على الأرقام والرموز العلمية والوحدات.
- انسخ text حرفيًا إلى narration.
- يجب أن يحتوي كل من text و narration على 8 أحرف على الأقل، وألا يتجاوز 900 حرف.
- لا تضف أي حقول غير مذكورة في بنية JSON.

الرسوم:
- اختر النوع المناسب: none أو flow أو compare أو cycle أو mindmap أو table.
- لا تنشئ رسمًا للزينة.
- استخدم labels واضحة ومختصرة.
- في الجدول استخدم headers وrows متطابقة الأعمدة.
- أعد labels وheaders وrows حتى عندما تكون فارغة.

أعد JSON صالحًا فقط بهذه البنية:
{
  "title": "عنوان الدرس",
  "points": [
    {
      "title": "عنوان المحور",
      "cues": [
        {
          "text": "شرح واضح ومتكامل",
          "narration": "النص نفسه حرفيًا",
          "tone": "idea"
        },
        {
          "text": "مثال أو توضيح إضافي",
          "narration": "النص نفسه حرفيًا",
          "tone": "example"
        }
      ],
      "diagram": {
        "kind": "none",
        "labels": [],
        "headers": [],
        "rows": []
      }
    }
  ]
}

قواعد نهائية:
- أنشئ من 3 إلى 7 محاور.
- أنشئ من 2 إلى 4 بطاقات في كل محور.
- استخدم tone واحدًا فقط من: idea أو detail أو example أو formula.
- أعد جميع الحقول المطلوبة دون إضافة حقول أخرى.
- أعد JSON صالحًا فقط دون أي نص خارجه.`;

async function askGroq(content: string): Promise<Lesson> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing.");
  }

  let response: Response | null = null;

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
          max_completion_tokens: 2800,
        }),
      },
    );

    if (response.ok) break;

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

  // معالجة احتياطية لتوافق استجابة النموذج مع مخطط البيانات.
  if (Array.isArray(parsed.points)) {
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

          // حذف الحقل غير المدعوم في المخطط.
          delete cue.heading;

          // تحويل نوع التعريف القديم إلى نوع مدعوم.
          if (cue.tone === "definition") {
            cue.tone = "detail";
          }

          const allowedTones = [
            "idea",
            "detail",
            "example",
            "formula",
          ];

          if (!allowedTones.includes(cue.tone)) {
            cue.tone = "idea";
          }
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
