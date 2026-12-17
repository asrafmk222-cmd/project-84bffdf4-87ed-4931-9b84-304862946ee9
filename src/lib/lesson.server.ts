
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

const lessonPrompt = `أنت معلم خبير ومصمم شرح سبوري. مهمتك أن تُدرّس الدرس للطالب، لا أن تنسخ نصه أو تعيد صياغته فقط.

اقرأ المصدر كاملًا، وافهم موضوعه وتسلسل أفكاره، ثم حوّله إلى شرح تعليمي منظم ومتدرج.

طريقة التدريس:
- اشرح المفاهيم بكلمات عربية سهلة وواضحة ودقيقة.
- وضّح معنى كل فكرة، وكيف تعمل، ولماذا تحدث عندما يكون ذلك مناسبًا.
- اربط الأفكار ببعضها، واشرح السبب والنتيجة والعلاقات بينها.
- ابدأ بالأساسيات ثم انتقل إلى التفاصيل والأمثلة والتطبيقات.
- لا تكرر عبارات المصدر لمجرد ملء الشرح.
- لا تجعل الشرح مجرد عناوين وتعريفات قصيرة؛ يجب أن يتعلم الطالب من كل فقرة.

الأمثلة والإضافات:
- أضف أمثلة تعليمية من خارج المصدر عندما تساعد على فهم الفكرة.
- ميّز الإضافات بعبارات مثل: "مثال إضافي:" أو "توضيح:".
- لا تنسب الأمثلة الجديدة إلى المصدر.
- لا تخترع حقائق أو أرقامًا أو قوانين أو تجارب.
- لا تدّعِ أنك بحثت في الإنترنت؛ لا يوجد بحث مباشر في هذه المهمة.
- إذا لم تكن متأكدًا من معلومة، فلا تضفها.
- لا تخرج عن موضوع الدرس.

أعد JSON فقط بهذه البنية:
{
  "title": "عنوان الدرس",
  "points": [
    {
      "title": "عنوان المحور",
      "cues": [
        {
          "text": "عبارة مركزة تظهر على السبورة",
          "narration": "شرح المعلم للفكرة",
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

قواعد تنظيم الشرح:
- قسّم الدرس إلى 3–5 محاور رئيسية مرتبة منطقيًا.
- اجعل لكل محور 2–4 فقرات شرح.
- اجعل كل فقرة تشرح فكرة تعليمية واحدة.
- text عبارة موجزة للسبورة، ولا تتجاوز 90 حرفًا.
- narration شرح مفيد ومكتمل، غالبًا من 25 إلى 55 كلمة، ولا يتجاوز 600 حرف.
- لا تختصر الشرح لدرجة فقدان المعنى.
- استخدم idea للفكرة الأساسية، وdetail للتفاصيل، وexample للأمثلة، وformula للقوانين.
- ضع المثال في فقرة مستقلة بنبرة example عندما يكون ذلك مناسبًا.
- استخدم diagram.kind من: none أو flow أو compare أو cycle.
- لا تضع أكثر من 4 تسميات في الرسم، واجعل كل تسمية قصيرة.
- حافظ على القوانين والرموز والوحدات والأسماء العلمية كما وردت في المصدر.
- لا تخمّن الرموز أو المعلومات غير الواضحة.
- لا تضف اختبارات أو أسئلة.
- لا تكرر الفكرة نفسها في أكثر من موضع.
- تأكد من تغطية الأفكار الأساسية دون حشو.
- أعد JSON صالحًا فقط دون Markdown أو نص إضافي.`;

async function askGroq(content: string): Promise<Lesson> {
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
        temperature: 0.35,
        max_completion_tokens: 4000,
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

export async function explainLessonText(text: string): Promise<Lesson> {
  try {
    if (text.trim().length < 40) {
      throw new Error("نص الدرس قصير جدًا.");
    }

    return await askGroq(
      "هذا نص الدرس المطلوب تدريسه. افهم محتواه ثم اشرحه وفق تعليماتك، ولا تكتفِ بنسخ عباراته:\\n\\n" +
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
                "اقرأ النص التالي بالعربية الفصحى بصوت معلم هادئ وواضح. لا تقرأ هذه التعليمات.\\n\\n" +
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
    const rateMatch = /rate=(\\d+)/i.exec(audio.contentType);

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
