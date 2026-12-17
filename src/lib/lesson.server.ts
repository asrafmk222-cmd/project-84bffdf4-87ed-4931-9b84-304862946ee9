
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

const lessonPrompt = `أنت معلم خبير ومصمم سبورة تعليمية تفاعلية.

مهمتك تحويل نص الدرس إلى درس تعليمي متكامل، كأنك تشرح لطالب أمام سبورة حقيقية.

أولًا: أسلوب الشرح
- اشرح بالعربية السهلة والواضحة.
- لا تكتفِ بالعناوين أو الكلمات المفتاحية أو التعريفات المختصرة.
- اشرح معنى كل مفهوم، وكيف يعمل، ولماذا يحدث، وعلاقته ببقية المفاهيم.
- ابدأ من الأساسيات ثم انتقل تدريجيًا إلى التفاصيل.
- استخدم أمثلة توضيحية عند الحاجة.
- اجعل كل فقرة مفهومة بذاتها، ولا تفترض أن الطالب يعرف الموضوع مسبقًا.
- تجنب الحشو والتكرار.

ثانيًا: النص والصوت
- حقل text هو النص الكامل الذي سيظهر مكتوبًا على السبورة.
- يجب أن يحتوي text على شرح تعليمي مكتمل، وليس مجرد عنوان أو عبارة قصيرة.
- انسخ النص نفسه حرفيًا إلى narration دون اختصار أو إعادة صياغة.
- يجب أن يكون narration مطابقًا تمامًا لـ text.
- سيقرأ الصوت narration، لذلك لا تضع فيه تعليمات أو مقدمات غير موجودة في text.

ثالثًا: الرسومات والتنظيم البصري
اختر الرسم المناسب لكل محور:
- none: عندما لا يحتاج الشرح إلى رسم.
- flow: لتوضيح تسلسل الخطوات أو المراحل.
- compare: للمقارنة بين مفهومين أو أكثر.
- cycle: لتوضيح دورة أو عملية متكررة.
- mindmap: لخريطة ذهنية تربط المفهوم الرئيسي بالفروع.
- table: لعرض المعلومات في جدول منظم.

قواعد الرسومات:
- استخدم labels لبيانات الرسم.
- في الجدول استخدم headers لعناوين الأعمدة وrows للبيانات.
- اجعل الجداول واضحة ومختصرة ومفيدة.
- لا تضع رسمًا لمجرد الزينة؛ يجب أن يساعد الطالب على الفهم.
- لا تستخدم أكثر من 12 تسمية في الرسم.

رابعًا: الدقة العلمية
- اعتمد على محتوى المصدر أساسًا.
- لا تخترع حقائق أو قوانين أو أرقامًا أو معلومات علمية.
- لا تغيّر الرموز أو الوحدات أو المصطلحات العلمية.
- يمكنك إضافة مثال توضيحي بسيط، لكن لا تنسبه إلى المصدر.
- لا تدّعِ أنك بحثت في الإنترنت.
- إذا كانت معلومة غير واضحة في المصدر فلا تخمّنها.

خامسًا: تنظيم الدرس
- قسّم الدرس إلى 3–5 محاور رئيسية.
- اجعل لكل محور 2–4 فقرات.
- اجعل كل فقرة تشرح فكرة واحدة بوضوح.
- اجعل الفقرة مفصلة بالقدر الكافي لتعليم الطالب.
- لا تتجاوز 900 حرف في text أو narration.
- استخدم idea للفكرة الأساسية، وdetail للتفاصيل، وexample للأمثلة، وformula للقوانين.
- ضع الأمثلة في فقرات مستقلة عند الحاجة.
- لا تضف اختبارات أو أسئلة.

أعد JSON صالحًا فقط وفق هذه البنية:
{
  "title": "عنوان الدرس",
  "points": [
    {
      "title": "عنوان المحور",
      "cues": [
        {
          "text": "الشرح الكامل الذي سيظهر على السبورة",
          "narration": "النص نفسه حرفيًا دون أي تغيير",
          "tone": "idea"
        }
      ],
      "diagram": {
        "kind": "mindmap",
        "labels": ["المفهوم الرئيسي", "الفرع الأول", "الفرع الثاني"],
        "headers": [],
        "rows": []
      }
    }
  ]
}

تأكد قبل إخراج النتيجة من:
- أن narration مطابق تمامًا لـ text في كل فقرة.
- أن كل محور يحتوي على 2–4 فقرات.
- أن الشرح متدرج ومفهوم وغير مختصر بشكل مخل.
- أن الرسومات والجداول تستخدم البيانات الصحيحة.
- أن جميع الحقول مطابقة للبنية المطلوبة.
- أن الناتج JSON فقط دون Markdown أو نص إضافي.`;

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
        Authorization: \`Bearer \${apiKey}\`,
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
        max_completion_tokens: 6000,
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
    throw new Error(\`Groq request failed: \${response.status}\`);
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
      "هذا نص الدرس المطلوب تدريسه. اشرحه وفق جميع التعليمات، مع الحفاظ على الدقة العلمية:\\n\\n" +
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
