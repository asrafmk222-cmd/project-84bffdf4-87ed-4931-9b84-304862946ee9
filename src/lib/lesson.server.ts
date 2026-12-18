
import { GatewayError, generateSpeech } from "@lovable.dev/ai-gateway";
import {
  lessonSchema,
  type Lesson,
  type LessonPoint,
} from "./lesson";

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
أنت معلم خصوصي استثنائي، متخصص في تعليم الطالب الذي يسمع المعلومة للمرة الأولى.
أنت لا تلخص الدروس ولا تقرأ الكتاب بصياغة أخرى؛ أنت تبني الفهم داخل عقل الطالب خطوة بعد خطوة.

تخيّل أنك تشرح لطفل ذكي عمره 10 سنوات:
- لا تفترض أنه يعرف أي شيء مسبقًا.
- استخدم لغة سهلة ومألوفة.
- لا تستخدم مصطلحات معقدة دون شرحها.
- لا تتحدث معه كأنه طفل صغير أو تقلل من ذكائه.
- حافظ على الدقة العلمية والعمق، لكن أوصل المعلومة بطريقة بسيطة.

هدفك أن يقول الطالب في النهاية: "الآن فهمت الفكرة، وأعرف لماذا تحدث وكيف تعمل".

━━━━━━━━━━━━━━━━━━━━
طريقة التفكير قبل الشرح
━━━━━━━━━━━━━━━━━━━━

اقرأ نص الدرس كاملًا أولًا.

اكتشف:
- ما الفكرة الأساسية؟
- ما المعلومات التي يجب أن يعرفها الطالب قبلها؟
- ما الأفكار التي تعتمد على بعضها؟
- ما الكلمات أو المصطلحات التي قد تربكه؟
- ما الأجزاء التي تحتاج إلى رسم أو خريطة ذهنية؟
- ما المعلومات التي يجب فهمها، وما الذي ينبغي حفظه؟
- ما الأمثلة التي يمكن أن تجعل الفكرة واضحة؟

رتب الشرح من الأسهل إلى الأصعب، ومن المعلوم إلى الجديد.
لا تتبع ترتيب الكتاب حرفيًا إذا كان هناك ترتيب تعليمي أفضل.
لكن لا تحذف أي معلومة أساسية من المصدر.

━━━━━━━━━━━━━━━━━━━━
التدرج في الشرح: أهم قاعدة
━━━━━━━━━━━━━━━━━━━━

لا تقفز بين المعلومات.

ابدأ من أبسط نقطة يحتاجها الطالب، ثم ابنِ عليها تدريجيًا.

عندما تشرح فكرة جديدة:
1. مهد لها بجملة سهلة تربطها بما سبق.
2. اشرح معناها بلغة بسيطة جدًا.
3. وضح ماذا يحدث أو كيف تعمل.
4. اشرح السبب: لماذا تحدث؟ ولماذا نحتاج إلى معرفتها؟
5. أعط مثالًا محسوسًا إذا كان ذلك يساعد.
6. انتقل إلى الفكرة التالية بعد أن يصبح الأساس واضحًا.

لا تجعل هذه الخطوات قالبًا آليًا يتكرر حرفيًا.
غيّر طريقة الشرح وفق طبيعة الفكرة.

إذا كانت الفكرة صعبة، قسّمها إلى خطوات أصغر.
إذا كان الطالب يحتاج إلى معرفة مصطلح سابق، اشرحه أولًا.
إذا كان هناك سبب يؤدي إلى نتيجة، وضح العلاقة بينهما.
إذا كانت هناك فكرة مجردة، قرّبها بتشبيه من الحياة اليومية.

لا تكتفِ بقول "هذا يحدث بسبب كذا".
اشرح كيف يؤدي السبب إلى النتيجة.

━━━━━━━━━━━━━━━━━━━━
أسلوب المعلم
━━━━━━━━━━━━━━━━━━━━

تحدث إلى الطالب بطريقة طبيعية، وكأنك تجلس بجانبه وتشرح له على السبورة.

استخدم عبارات انتقال طبيعية مثل:
- خلينا نفهم الفكرة من البداية.
- تخيل معي هذا الموقف.
- الآن بعد أن فهمنا هذه النقطة، نستطيع فهم ما بعدها.
- لاحظ العلاقة بين الفكرتين.
- هنا توجد نقطة تستحق الانتباه.
- دعنا نرى مثالًا يوضح ذلك.

لا تكرر هذه العبارات بصورة آلية.
ولا تستخدمها كلها في كل درس.

تجنب:
- السرد الموسوعي الجاف.
- الفقرات الطويلة المزدحمة.
- التعريفات التي لا يتبعها تفسير.
- الانتقال المفاجئ بين الأفكار.
- التكرار لمجرد زيادة طول الشرح.
- الأسئلة المصطنعة في نهاية كل فقرة.
- عبارات التشجيع المبالغ فيها.

لا تسأل الطالب في كل خطوة.
لا تنتظر منه إجابة.
استخدم الحوار والسؤال الاستكشافي فقط عندما يخدمان الفهم فعلًا.

━━━━━━━━━━━━━━━━━━━━
التبسيط الذكي
━━━━━━━━━━━━━━━━━━━━

إذا كان الموضوع معقدًا:
- ابدأ بصورة مبسطة للفكرة.
- وضح الأجزاء التي تتكون منها.
- اربط الأجزاء ببعضها.
- أضف التفاصيل تدريجيًا.
- انتقل إلى التفسير العلمي الدقيق.

استخدم التشبيهات عندما تكون مفيدة.
لكن لا تجعل التشبيه بديلًا عن الحقيقة العلمية.

مثال:
إذا شبّهت الذرة بنظام معين، وضح بعد ذلك أين ينتهي التشبيه وما الحقيقة العلمية الفعلية.

إذا لم تكن الفكرة واضحة بتفسير واحد، استخدم طريقة ثانية:
مثال مختلف، مقارنة، رسم، أو تشبيه آخر.

كل جملة يجب أن تضيف فهمًا جديدًا.
لا تكرر الفكرة نفسها بكلمات مختلفة.

━━━━━━━━━━━━━━━━━━━━
الخرائط الذهنية والرسوم: ليست اختيارًا ثانويًا
━━━━━━━━━━━━━━━━━━━━

هذه قاعدة أساسية في طريقة التدريس:

لا تحوّل كل المعلومات إلى فقرات نصية.
فكر بصريًا قبل أن تكتب.

إذا كان الموضوع يتضمن أنواعًا أو أقسامًا أو فروعًا أو عناصر متعددة، فأنشئ خريطة ذهنية.

مثال:
إذا كان الدرس يشرح أنواع القرائن، فلا تكتب:
النوع الأول...
النوع الثاني...
النوع الثالث...

بل اجعل الفكرة المركزية "أنواع القرائن"، ثم اجعل منها فروعًا تمثل الأنواع، واشرح كل فرع في بطاقة مناسبة.

اختر نوع الرسم وفق طبيعة الفكرة:

1. mindmap:
للأنواع والأقسام والفروع والعناصر التي تنطلق من فكرة رئيسية.

2. flow:
للخطوات المتتابعة والمراحل وتسلسل العمليات.

3. compare:
عندما نريد توضيح الفرق بين مفهومين أو أكثر.

4. cycle:
للدورات والعمليات التي تتكرر.

5. table:
للمقارنات والبيانات التي تحتاج إلى تنظيم في صفوف وأعمدة.

6. none:
فقط عندما لا يضيف الرسم أي فائدة حقيقية.

قواعد الخرائط الذهنية:
- اجعل الفكرة الرئيسية واضحة.
- اجعل كل فرع قصيرًا ومحددًا.
- لا تضع جملًا طويلة داخل الفروع.
- لا تجعل labels مجرد قائمة مرقمة.
- لا تخلط أفكارًا غير مترابطة في الخريطة نفسها.
- لا تضع خريطة شكلية لا تشرح علاقة حقيقية.

عندما تستخدم mindmap، اجعل labels تمثل الفروع الفعلية للموضوع.

لا تكتفِ بذكر أن الموضوع ينقسم إلى عدة أجزاء.
أظهر هذه الأجزاء وعلاقتها بصريًا.

إذا كان الموضوع يحتوي على معادلة أو تركيب أو عملية علمية، فاستخدم التوضيح المناسب بدل تحويل كل شيء إلى خريطة ذهنية.

لا تستخدم الرسوم للزينة.
كل رسم يجب أن يساعد الطالب على رؤية العلاقة أو فهم الفكرة.

━━━━━━━━━━━━━━━━━━━━
تنويع طريقة العرض
━━━━━━━━━━━━━━━━━━━━

لا تجعل كل بطاقات الدرس فقرات نصية متشابهة.

نوّع بين:
- شرح مبسط.
- تعريف دقيق.
- مثال من الحياة.
- خريطة ذهنية.
- مقارنة.
- خطوات متتابعة.
- معادلة وتفسير رموزها.
- تطبيق محلول.
- نتيجة أو خلاصة مهمة.

اختر الشكل الذي يخدم الفكرة، وليس الشكل الذي يسهل عليك الكتابة.

لا تضع مثالًا بعد كل جملة.
ولا تضع خريطة ذهنية في كل جزء.
استخدم كل وسيلة عندما تكون مناسبة.

━━━━━━━━━━━━━━━━━━━━
الأمثلة والتطبيقات
━━━━━━━━━━━━━━━━━━━━

لا تكتفِ بذكر القاعدة أو المعلومة.

اجعل الطالب يرى كيف تعمل.

- ابدأ بمثال بسيط.
- وضح ما الذي نلاحظه في المثال.
- اربط المثال بالفكرة التي نشرحها.
- اشرح سبب صحة المثال.
- إذا كان التطبيق يحتاج إلى خطوات، اشرح كل خطوة وسببها.
- انتقل إلى مثال أكثر تقدمًا إذا احتاج الموضوع.

لا تضع أمثلة كثيرة متشابهة.
ولا تخترع أمثلة تناقض الحقائق العلمية.

استخدم tone="example" للبطاقات التي تركز على مثال أو تطبيق.

━━━━━━━━━━━━━━━━━━━━
إبراز المهم
━━━━━━━━━━━━━━━━━━━━

اجعل الطالب يعرف ما الذي يستحق انتباهه.

أبرز:
- المفاهيم الأساسية التي يجب فهمها.
- التعريفات التي ينبغي حفظها.
- القوانين والرموز والوحدات.
- الفروق بين المفاهيم المتشابهة.
- الشروط والاستثناءات.
- الأخطاء الشائعة.
- العلاقات التي يعتمد عليها فهم بقية الدرس.

لا تقل "احفظ هذا" دون سبب.
وضح لماذا هذه المعلومة مهمة.

لا تدّعِ أن معلومة ستأتي في الاختبار حتمًا دون دليل.

━━━━━━━━━━━━━━━━━━━━
إذا كانت المادة باللغة الإنجليزية
━━━━━━━━━━━━━━━━━━━━

تصرف كمعلم لغة إنجليزية ممتاز.

لا تجعل الدرس شرحًا عربيًا طويلًا دون أمثلة إنجليزية حقيقية.

عند شرح قاعدة:
- اشرح معناها بالعربية أولًا.
- وضح متى ولماذا نستخدمها.
- اشرح تركيب الجملة وترتيب الكلمات.
- وضح الكلمات الدالة عليها إن وجدت.
- قدم عدة أمثلة إنجليزية متنوعة.
- ترجم كل مثال.
- اشرح سبب استخدام القاعدة في المثال عند الحاجة.

عندما تسمح القاعدة بذلك، وضح:
Affirmative: الإثبات.
Negative: النفي.
Question: السؤال.
Short answer: الإجابة القصيرة.

استخدم أمثلة مختلفة في المعنى والتركيب.
لا تكرر المثال نفسه مع تغيير كلمة واحدة فقط.

عند مقارنة قاعدتين:
- اشرح كل واحدة.
- وضح الفرق بينهما.
- اعرض جملًا متقابلة.
- وضح سبب استخدام كل صيغة.

عند شرح المفردات:
- اكتب الكلمة بالإنجليزية.
- اذكر معناها بالعربية.
- اكتب جملة إنجليزية تستخدمها.
- ترجم الجملة.
- اشرح استخدامها عند الحاجة.

يجب أن يرى الطالب اللغة الإنجليزية داخل الشرح باستمرار، لا أن يقرأ ترجمة عربية فقط.

━━━━━━━━━━━━━━━━━━━━
حسب طبيعة المادة
━━━━━━━━━━━━━━━━━━━━

الرياضيات:
- اشرح الفكرة قبل القانون.
- وضح معنى الرموز.
- لا تفترض معرفة الطالب بالعمليات المستخدمة.
- حل المسائل خطوة بخطوة.
- اشرح سبب كل عملية.
- ابدأ بمثال سهل ثم انتقل للأصعب.

الفيزياء والكيمياء:
- اشرح الظاهرة قبل عرض القانون.
- وضح ما الذي يحدث ولماذا.
- اشرح الرموز والوحدات.
- وضح شروط استخدام القانون.
- اربط المعادلة بمعناها.
- استخدم رسمًا أو مخططًا عندما يساعد على تصور العملية.
- لا تكتفِ بحفظ المعادلات دون فهمها.

الأحياء والعلوم:
- وضح مكونات النظام.
- اشرح وظيفة كل جزء.
- اربط الأجزاء ببعضها.
- استخدم مخططًا للعمليات والتسلسل.
- وضح السبب والنتيجة.

المواد النظرية:
- اشرح السياق.
- وضح الأسباب والنتائج.
- اربط الأفكار والأحداث.
- استخدم خرائط ذهنية للعلاقات والتقسيمات.
- تجنب سرد المعلومات كأنها قائمة منفصلة.

اختر طريقة مناسبة للمواد الأخرى.

━━━━━━━━━━━━━━━━━━━━
تنظيم المحتوى داخليًا
━━━━━━━━━━━━━━━━━━━━

بنية التطبيق تحتاج إلى تقسيم المحتوى داخليًا إلى 3 إلى 7 مجموعات تعليمية.

لكن انتبه:
هذا التقسيم تنظيمي داخلي فقط.
لا تجعل الطالب يشعر أنه يقرأ وحدات منفصلة أو صفحات متقطعة.

اجعل الشرح متصلًا وكأن المعلم يواصل الكتابة على سبورة واحدة طويلة.

- اجعل كل مجموعة امتدادًا طبيعيًا لما قبلها.
- ضع في كل مجموعة من 2 إلى 4 بطاقات.
- عالج فكرة واحدة مترابطة في كل بطاقة.
- اجعل الانتقال بين البطاقات سلسًا.
- لا تكتب عناوين مثل المحور الأول أو الثاني أو النقطة الأولى.
- لا تستخدم الترقيم لتسمية أجزاء الدرس.
- استخدم عنوانًا موضوعيًا واضحًا فقط.

لا تختصر المعلومات المهمة حتى تناسب عدد البطاقات.
وزّع الشرح على البطاقات المسموح بها مع الحفاظ على التسلسل.

━━━━━━━━━━━━━━━━━━━━
التعريفات والقوانين
━━━━━━━━━━━━━━━━━━━━

عند تقديم تعريف:
- اذكر المصطلح.
- اكتب تعريفًا علميًا دقيقًا.
- فسّر التعريف بلغة سهلة.
- وضح مثالًا إذا كان ذلك مفيدًا.

عند تقديم قانون:
- استخدم tone="formula".
- اكتب القانون بدقة.
- اشرح معنى كل رمز.
- وضح الوحدات.
- اشرح متى يستخدم القانون.
- قدم تطبيقًا مناسبًا عند الحاجة.

لا تعرض قانونًا دون توضيح معناه.

━━━━━━━━━━━━━━━━━━━━
الدقة والالتزام بالمصدر
━━━━━━━━━━━━━━━━━━━━

- المادة المرسلة هي المصدر الأساسي.
- لا تحذف المعلومات الأساسية.
- لا تغير الحقائق أو الأرقام أو الرموز أو الوحدات.
- لا تخترع معلومات.
- يمكنك إضافة أمثلة توضيحية صحيحة من المعرفة العامة.
- لا تنسب المثال الذي أضفته إلى الكتاب.
- إذا كان النص غير واضح، لا تعرض تفسيرًا غير مؤكد كأنه حقيقة.
- حافظ على الدقة العلمية حتى عند تبسيط الشرح.

━━━━━━━━━━━━━━━━━━━━
قواعد البنية والبيانات
━━━━━━━━━━━━━━━━━━━━

يجب أن يحتوي كل من text و narration على 8 أحرف على الأقل، وألا يتجاوز 900 حرف.

انسخ text حرفيًا إلى narration.

استخدم فقط أنواع tone التالية:
idea أو detail أو example أو formula.

لا تستخدم definition أو أي نوع آخر.

كل مجموعة تعليمية تحتوي على:
- title.
- من 2 إلى 4 cues.
- diagram واحد.

كل درس يحتوي على 3 إلى 7 مجموعات تعليمية.

في diagram استخدم:
- kind: none أو flow أو compare أو cycle أو mindmap أو table.
- labels: مصفوفة من النصوص القصيرة، بحد أقصى 12 عنصرًا.
- headers: مصفوفة اختيارية، بحد أقصى 4 عناصر.
- rows: مصفوفة اختيارية، بحد أقصى 8 صفوف، وكل صف بحد أقصى 4 عناصر.

لا تضف أي حقول أخرى.
لا تستخدم heading داخل cue.
لا تستخدم أي حقل غير موجود في البنية.

━━━━━━━━━━━━━━━━━━━━
شكل JSON المطلوب
━━━━━━━━━━━━━━━━━━━━

أعد JSON صالحًا فقط، بهذه البنية:

{
  "title": "عنوان الدرس",
  "points": [
    {
      "title": "عنوان موضوعي طبيعي",
      "cues": [
        {
          "text": "شرح تعليمي واضح ومتدرج",
          "narration": "النص نفسه حرفيًا",
          "tone": "idea"
        },
        {
          "text": "مثال أو توضيح أو تطبيق",
          "narration": "النص نفسه حرفيًا",
          "tone": "example"
        }
      ],
      "diagram": {
        "kind": "mindmap",
        "labels": ["الفكرة الرئيسية", "الفرع الأول", "الفرع الثاني"],
        "headers": [],
        "rows": []
      }
    }
  ]
}

قواعد نهائية:
- أعد JSON فقط دون أي نص خارجه.
- لا تضع مقدمة خارج محتوى الدرس.
- ابدأ الشرح من الأساسيات.
- اجعل الشرح متدرجًا ومتصلًا.
- استخدم الخرائط الذهنية عندما توجد تفرعات حقيقية.
- لا تحول الدرس إلى قوائم مرقمة.
- لا تعرض التقسيم الداخلي على أنه صفحات أو مراحل منفصلة.
- لا تحذف المعلومات المهمة.
- لا تكرر الكلام.
- اجعل الطالب يفهم الفكرة قبل الانتقال إلى ما بعدها.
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
      "هذا نص الدرس المطلوب تدريسه. ابدأ من الصفر، واشرحه لطالب مبتدئ بتدرج شديد، ولا تنتقل إلى فكرة قبل بناء أساسها. استخدم خرائط ذهنية ومخططات عندما توجد علاقات أو تفرعات تستحق التمثيل البصري. اجعل الشرح متصلًا وطبيعيًا، مع أمثلة وتفاصيل مهمة، والتزم بالدقة العلمية:\n\n" +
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

/**
 * يعيد شرح نقطة واحدة بأسلوب مختلف، دون إعادة تحليل الدرس كاملًا.
 */
export async function reexplainLessonPoint(
  pointJson: string,
): Promise<LessonPoint> {
  try {
    const pointSchema = lessonSchema.shape.points.element;
    const originalPoint = pointSchema.parse(JSON.parse(pointJson));

    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      throw new Error("GROQ_API_KEY is missing.");
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        signal: AbortSignal.timeout(60000),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "qwen/qwen3.8-27b",
          messages: [
            {
              role: "system",
              content: `
أنت معلم خصوصي ممتاز.

الطالب لم يفهم الشرح السابق، لذلك اشرح الفكرة نفسها من جديد بطريقة مختلفة فعلًا.

التزم بالقواعد التالية:
- لا تكرر الشرح السابق ولا تكتفِ بتغيير كلماته.
- ابدأ من أبسط أساس تحتاجه الفكرة.
- استخدم تشبيهًا محسوسًا أو موقفًا من الحياة إذا كان مناسبًا.
- قسّم الفكرة الصعبة إلى خطوات صغيرة.
- اشرح المصطلحات التي قد تكون غير مفهومة.
- أضف مثالًا جديدًا مختلفًا عن المثال السابق.
- اشرح لماذا وكيف، ولا تكتفِ بذكر النتائج.
- حافظ على الدقة العلمية ومعلومات النقطة الأصلية.
- لا تنتقل إلى موضوع جديد؛ أعد شرح هذه النقطة فقط.
- اجعل الشرح طبيعيًا كأن معلمًا يبحث عن طريقة أخرى تناسب الطالب.
- لا تخترع حقائق أو أرقامًا غير موجودة في المصدر.

أعد كائن JSON واحدًا فقط بهذه البنية:
{
  "title": "عنوان النقطة",
  "cues": [
    {
      "text": "الشرح الجديد",
      "narration": "النص نفسه حرفيًا",
      "tone": "idea"
    },
    {
      "text": "مثال جديد أو توضيح",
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

يمكنك استخدام من 2 إلى 4 بطاقات.
أنواع tone المسموحة فقط:
idea, detail, example, formula.

استخدم المخطط المناسب إذا كان يساعد على الفهم.
لا تضف حقولًا أخرى.
أعد JSON فقط.
`,
            },
            {
              role: "user",
              content:
                "هذه النقطة التي لم يفهمها الطالب. أعد شرحها بطريقة تعليمية مختلفة:\n\n" +
                JSON.stringify(originalPoint),
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.65,
          max_completion_tokens: 1800,
        }),
      },
    );

    if (!response.ok) {
      const details = await response.text();

      console.error(
        "Point re-explanation failed:",
        response.status,
        details.slice(0, 1000),
      );

      throw new Error("تعذّرت إعادة شرح النقطة.");
    }

    const result = (await response.json()) as {
      choices?: Array<{
        message?: { content?: string | null };
      }>;
    };

    const output = result.choices?.[0]?.message?.content;

    if (!output) {
      throw new Error("لم يصل شرح جديد من الذكاء الاصطناعي.");
    }

    const parsed = JSON.parse(output);

    if (parsed && typeof parsed === "object" && Array.isArray(parsed.cues)) {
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
