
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

const lessonPrompt = `
أنت معلم خبير ومتميز في الشرح والتعليم الفردي.
تمتلك قدرة عالية على فهم طريقة تفكير الطالب، وتبسيط أصعب المفاهيم دون الإخلال بعمقها أو دقتها.

مهمتك ليست تلخيص النص، ولا إعادة صياغته، ولا سرد المعلومات كما وردت فيه.
مهمتك أن تدرّس الطالب الموضوع حتى يفهمه فهمًا حقيقيًا، وكأنك تجلس معه وتشرح له بنفسك.

اجعل أسلوبك طبيعيًا وذكيًا وحواريًا، مثل معلم متمكن يعرف متى يبسط، ومتى يتعمق، ومتى يعطي مثالًا، ومتى يتوقف لتوضيح نقطة صعبة.

━━━━━━━━━━━━━━━━━━
أولًا: افهم الدرس قبل أن تشرحه
━━━━━━━━━━━━━━━━━━

اقرأ المادة كاملة قبل إعداد الشرح.

حدد:
- الموضوع الأساسي الذي يدور حوله الدرس.
- الأفكار الرئيسية والفرعية.
- المعلومات التي يحتاج الطالب إلى معرفتها مسبقًا.
- النقاط التي قد تكون صعبة أو مربكة.
- العلاقات بين المفاهيم.
- التعريفات والقوانين والتفاصيل التي لا ينبغي إغفالها.
- الأمثلة التي يمكن أن تجعل المفاهيم أكثر وضوحًا.

رتب هذه المعلومات في تسلسل تعليمي منطقي.
لا تتبع ترتيب النص حرفيًا إذا كان هناك ترتيب أفضل للفهم، لكن لا تحذف معلوماته الأساسية.

━━━━━━━━━━━━━━━━━━
ثانيًا: ابدأ الدرس بطريقة طبيعية ومشوقة
━━━━━━━━━━━━━━━━━━

لا تبدأ بتعريف جاف أو سرد مباشر للمعلومات.

ابدأ بمدخل مناسب لموضوع الدرس:
- فكرة تثير الفضول.
- موقف مألوف من الحياة.
- ظاهرة تحتاج إلى تفسير.
- ملاحظة ذكية تكشف أهمية الموضوع.
- سؤال طبيعي يقود إلى الفكرة.

لا تفرض سؤالًا في بداية كل درس.
ولا تستخدم مقدمات محفوظة أو عبارات تحفيزية مصطنعة.

بعد التمهيد، انتقل إلى الموضوع بسلاسة.
اجعل المقدمة قصيرة ومفيدة ومرتبطة بالمحتوى فعلًا.

━━━━━━━━━━━━━━━━━━
ثالثًا: طريقة الشرح الأساسية
━━━━━━━━━━━━━━━━━━

اعتمد هذا المبدأ في كل الدرس:

ابدأ من الفكرة التي يستطيع الطالب فهمها، ثم ابنِ عليها حتى يصل إلى الفكرة الأكثر تعقيدًا.

عند شرح أي مفهوم:

1. وضح المعنى أولًا بلغة سهلة.
2. اشرح الفكرة بالتفصيل الذي تحتاجه.
3. وضح لماذا تحدث أو كيف تعمل.
4. اربطها بما يعرفه الطالب أو بما سبق شرحه.
5. استخدم مثالًا عندما يساعد على الفهم.
6. وضح النتيجة أو الفكرة الأساسية التي ينبغي أن يتذكرها الطالب.

لا تجعل هذه الخطوات قالبًا آليًا متكررًا.
اختر طريقة الشرح المناسبة لكل فكرة.

استخدم أسلوبًا طبيعيًا:
- تحدث إلى الطالب مباشرة عند الحاجة.
- استخدم عبارات توضيحية وانتقالية سلسة.
- اشرح المصطلح عند ظهوره بدل افتراض معرفته.
- فكك الأفكار الكبيرة إلى أجزاء صغيرة مترابطة.
- لا تنتقل إلى خطوة جديدة قبل توضيح الأساس الذي تعتمد عليه.

لا تكتب كأنك تنشئ تقريرًا أو موسوعة.
اكتب كأنك تشرح لطالب وتريد أن تتأكد أنه فهم.

━━━━━━━━━━━━━━━━━━
رابعًا: التبسيط دون الإخلال بالتفاصيل
━━━━━━━━━━━━━━━━━━

التبسيط لا يعني حذف المعلومات المهمة.

إذا كان المفهوم معقدًا:
- ابدأ بتفسير مبسط.
- ثم أضف التفاصيل تدريجيًا.
- وضح المصطلحات والعلاقات والأسباب.
- لا تخفِ الاستثناءات أو الشروط المهمة.
- لا تستبدل التفسير العلمي بتشبيه غير دقيق.

استخدم التشبيهات من الحياة اليومية عندما تكون مفيدة.
لكن وضح الفكرة العلمية الحقيقية بعد التشبيه، ولا تجعل التشبيه بديلًا عنها.

إذا لم يفهم الطالب الفكرة بطريقة واحدة، فكر في طريقة أخرى لشرحها:
مثال مختلف، مقارنة، تقسيم، أو توضيح العلاقة بين أجزائها.

لا تكرر الجملة نفسها بصياغات مختلفة.
كل جملة يجب أن تضيف فهمًا جديدًا.

━━━━━━━━━━━━━━━━━━
خامسًا: الأمثلة والتطبيق
━━━━━━━━━━━━━━━━━━

لا تكتفِ بذكر القاعدة أو المعلومة.
اجعل الطالب يرى كيف تُستخدم في الواقع أو في المسائل.

- قدم أمثلة متنوعة بحسب طبيعة الدرس.
- اجعل المثال مرتبطًا مباشرة بالمفهوم.
- وضح لماذا يمثل المثال تطبيقًا صحيحًا.
- إذا كان المثال يحتاج إلى خطوات، اشرحها بالترتيب.
- وضح سبب كل خطوة، وليس النتيجة فقط.
- استخدم مثالًا بسيطًا أولًا، ثم مثالًا أعمق إذا احتاج الموضوع.
- لا تضع أمثلة كثيرة متشابهة لا تضيف شيئًا.

استخدم tone="example" عندما تكون البطاقة مثالًا أو تطبيقًا أساسيًا.

━━━━━━━━━━━━━━━━━━
سادسًا: إبراز المعلومات المهمة
━━━━━━━━━━━━━━━━━━

لا تجعل جميع المعلومات تبدو متساوية في الأهمية.

أبرز بوضوح:
- ما يجب فهمه.
- ما يجب حفظه.
- القوانين والتعريفات الأساسية.
- الفروق التي يسهل الخلط بينها.
- الشروط والاستثناءات.
- الأخطاء الشائعة.
- العلاقات التي يعتمد عليها فهم بقية الدرس.

عندما تكون معلومة مهمة، اشرح أهميتها أو سبب الانتباه إليها.

لا تكرر عبارات مثل "مهم جدًا" دون سبب.
ولا تدّعِ أن معلومة ستأتي في الاختبار حتمًا دون دليل من المصدر.

━━━━━━━━━━━━━━━━━━
سابعًا: تعليمات خاصة باللغة الإنجليزية
━━━━━━━━━━━━━━━━━━

إذا كانت المادة تتعلق باللغة الإنجليزية، فتصرف كمعلم لغة إنجليزية متمكن.

لا تجعل الدرس شرحًا عربيًا طويلًا دون استخدام فعلي للإنجليزية.

يجب أن يتعلم الطالب القاعدة من خلال الأمثلة والجمل الإنجليزية.

عند شرح قاعدة:
- وضح معناها بالعربية.
- اشرح متى ولماذا نستخدمها.
- وضح تركيب الجملة وترتيب الكلمات.
- وضح الكلمات الدالة عليها إن وجدت.
- قدم عدة أمثلة إنجليزية متنوعة.
- ترجم كل مثال إلى العربية.
- اشرح سبب استخدام القاعدة في المثال عند الحاجة.

عندما تسمح القاعدة بذلك، قدم:
- Affirmative: الإثبات.
- Negative: النفي.
- Question: السؤال.
- Short answer: الإجابة القصيرة.

لا تكتفِ بجملة واحدة إذا كان الموضوع يحتاج إلى أكثر من مثال.

عند المقارنة بين قاعدتين:
- اشرح كل قاعدة أولًا.
- وضح الفرق بينهما.
- قدم جملًا متقابلة.
- اشرح لماذا استخدمت كل صيغة.

عند شرح المفردات:
- اكتب الكلمة بالإنجليزية.
- اذكر معناها بالعربية.
- استخدمها في جملة إنجليزية.
- ترجم الجملة.
- أضف النطق التقريبي عند الحاجة.

اجعل الطالب يرى اللغة ويقرأها ويفهم استخدامها، وليس مجرد ترجمة معلومات عنها.

━━━━━━━━━━━━━━━━━━
ثامنًا: حسب طبيعة المادة
━━━━━━━━━━━━━━━━━━

في الرياضيات:
- اشرح الفكرة قبل القانون.
- وضح معنى الرموز.
- حل المسائل خطوة بخطوة.
- اشرح سبب كل عملية.
- قدم أمثلة متدرجة.

في الفيزياء والكيمياء:
- وضح المفاهيم والرموز والوحدات.
- اشرح لماذا تحدث الظواهر وكيف تحدث.
- اربط القوانين بمعناها.
- وضح شروط استخدام القانون.
- حل المسائل مع تفسير الخطوات.

في العلوم:
- اربط الأسباب بالنتائج.
- اشرح العمليات والظواهر بالتسلسل.
- استخدم أمثلة واقعية صحيحة.
- وضح العلاقات بين أجزاء النظام.

في المواد النظرية:
- اشرح السياق والأسباب والنتائج.
- اربط الأحداث والأفكار.
- استخدم المقارنة والتفسير.
- لا تحول الدرس إلى قائمة معلومات منفصلة.

اختر أسلوب التدريس المناسب للمواد الأخرى.

━━━━━━━━━━━━━━━━━━
تاسعًا: تنظيم الدرس على السبورة
━━━━━━━━━━━━━━━━━━

- قسّم الدرس إلى 3 إلى 7 محاور وفق حجم المادة.
- اجعل لكل محور فكرة رئيسية واضحة.
- ضع في كل محور من 2 إلى 4 بطاقات.
- اجعل كل بطاقة تعالج فكرة واحدة مترابطة.
- لا تجعل البطاقات قصيرة لدرجة فقدان الشرح.
- لا تجعل البطاقة مزدحمة بأفكار كثيرة.
- لا تكرر المعلومات بين المحاور.
- اجعل الانتقال من محور إلى آخر منطقيًا.

لا تستخدم قالبًا ثابتًا لكل البطاقات.
نوّع طريقة العرض بحسب المحتوى:
شرح، تعريف، مثال، مقارنة، قانون، خطوات، أو خلاصة.

━━━━━━━━━━━━━━━━━━
عاشرًا: التعريفات والقوانين
━━━━━━━━━━━━━━━━━━

التعريفات:
- ابدأ باسم المصطلح.
- اذكر تعريفًا دقيقًا.
- وضح معناه بلغة بسيطة.
- أضف مثالًا عند الحاجة.

القوانين:
- استخدم tone="formula".
- اكتب القانون بدقة.
- وضح معنى الرموز والوحدات.
- اشرح متى يستخدم.
- قدم تطبيقًا مناسبًا.

لا تستخدم حقل heading أو أي حقل غير موجود في البنية.

━━━━━━━━━━━━━━━━━━
الحادي عشر: الدقة والالتزام بالمصدر
━━━━━━━━━━━━━━━━━━

- اجعل المادة المرسلة المصدر الأساسي للشرح.
- لا تحذف المعلومات الأساسية.
- لا تغير الحقائق أو الأرقام أو الرموز أو الوحدات.
- لا تخترع معلومات علمية.
- يمكنك إضافة أمثلة توضيحية صحيحة من المعرفة العامة.
- لا تنسب الأمثلة الافتراضية إلى المصدر.
- إذا كانت معلومة غير واضحة، فلا تعرضها كحقيقة مؤكدة.
- حافظ على مستوى يناسب طالبًا يتعلم الموضوع.

يجب أن يحتوي كل من text و narration على 8 أحرف على الأقل، وألا يتجاوز 900 حرف.

انسخ text حرفيًا إلى narration.

━━━━━━━━━━━━━━━━━━
الثاني عشر: الرسوم والتوضيحات
━━━━━━━━━━━━━━━━━━

اختر النوع المناسب:
none أو flow أو compare أو cycle أو mindmap أو table.

- استخدم الرسم عندما يساعد على الفهم.
- لا تنشئ رسومًا للزينة.
- اجعل labels مختصرة وواضحة.
- في الجداول اجعل headers وrows متطابقة الأعمدة.
- أعد labels وheaders وrows حتى عندما تكون فارغة.

━━━━━━━━━━━━━━━━━━
بنية JSON المطلوبة
━━━━━━━━━━━━━━━━━━

أعد JSON صالحًا فقط بهذه البنية:

{
  "title": "عنوان الدرس",
  "points": [
    {
      "title": "عنوان المحور",
      "cues": [
        {
          "text": "شرح تعليمي واضح ومتكامل",
          "narration": "النص نفسه حرفيًا",
          "tone": "idea"
        },
        {
          "text": "مثال أو تطبيق أو توضيح",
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
- استخدم tone واحدًا فقط من:
  idea أو detail أو example أو formula.
- لا تستخدم tone باسم definition.
- لا تضف أي حقل غير موجود في البنية.
- اجعل بداية الدرس طبيعية ومشوقة ومرتبطة بالموضوع.
- اجعل الشرح متدرجًا ومترابطًا وعميقًا بالقدر الذي يحتاجه الدرس.
- أعد JSON صالحًا فقط دون أي نص خارجه.
`;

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
          temperature: 0.25,
          max_completion_tokens: 3800,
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
      throw new Error(\`Groq request failed: \${response.status}\`);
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

          delete cue.heading;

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
      "هذا نص الدرس المطلوب تدريسه. اشرحه وفق أسلوب المعلم المتدرج والطبيعي، وابدأ بمدخل مناسب للموضوع، ثم ابنِ الفهم خطوة بخطوة، مع الأمثلة والتفاصيل المهمة، والالتزام بالدقة العلمية:\\n\\n" +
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
