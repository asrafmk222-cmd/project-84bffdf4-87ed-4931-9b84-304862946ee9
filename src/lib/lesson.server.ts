import { GatewayError, generateSpeech, streamResponse } from "@lovable.dev/ai-gateway";

import { lessonSchema, type Lesson } from "./lesson";

const lessonJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "points"],
  properties: {
    title: { type: "string", minLength: 2, maxLength: 100 },
    points: {
      type: "array",
      minItems: 3,
      maxItems: 7,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "cues", "diagram"],
        properties: {
          title: { type: "string", minLength: 2, maxLength: 80 },
          cues: {
            type: "array",
            minItems: 2,
            maxItems: 4,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["text", "narration", "tone"],
              properties: {
                text: { type: "string", minLength: 2, maxLength: 90 },
                narration: { type: "string", minLength: 8, maxLength: 600 },
                tone: { type: "string", enum: ["idea", "detail", "example", "formula"] },
              },
            },
          },
          diagram: {
            type: "object",
            additionalProperties: false,
            required: ["kind", "labels"],
            properties: {
              kind: { type: "string", enum: ["none", "flow", "compare", "cycle"] },
              labels: {
                type: "array",
                maxItems: 4,
                items: { type: "string", minLength: 1, maxLength: 28 },
              },
            },
          },
        },
      },
    },
  },
} as const;

export const creditErrorMessage =
  "توقف الذكاء الاصطناعي لعدم توفر رصيد. راجع رصيد Lovable قبل إعادة المحاولة.";

function serviceError(error: unknown, fallback: string): Error {
  return new Error(
    error instanceof GatewayError && error.httpStatus === 402 ? creditErrorMessage : fallback,
  );
}

const lessonPrompt = `أنت معلم خبير ومصمم شرح سبوري. اقرأ الملف المرفق كاملًا، بما فيه النصوص والصور والجداول، ثم حوّله إلى درس عربي واضح مبني على محتواه فقط.

أعد JSON مطابقًا للمخطط، بلا أي نص خارجه.
- قسّم الدرس إلى 4–6 نقاط مرتبة من الفكرة الأساسية إلى التطبيق.
- اجعل كل نقطة 2–4 لحظات شرح (cues)، كل لحظة تضيف معرفة جديدة ولا تكرر سابقتها.
- text هو ما سيُكتب على السبورة: عبارة واحدة موجزة لا تتجاوز 70 حرفًا، وليست نسخة حرفية من narration.
- narration هو شرح صوتي عربي فصيح طبيعي من 20–40 كلمة للحظة، يخاطب الطالب ويشرح الفكرة التي ستظهر في اللحظة نفسها.
- استخدم tone=idea للفكرة، detail للتفصيل، example للمثال، formula للقانون أو العلاقة الرياضية.
- أضف diagram فقط عندما يوضح علاقة حقيقية: flow لتسلسل، compare للمقارنة، cycle للدورة. اجعل labels قصيرة ودقيقة، وإلا استخدم none ومصفوفة فارغة.
- لا تذكر الملف أو عملية التحليل، ولا تضف مقدمات عامة أو اختبارات أو أسئلة أو معلومات غير موجودة في الدرس.
- اكتب جميع العناوين والنصوص والشرح والتسميات بالعربية، مع الإبقاء على المصطلح العلمي الأجنبي بين قوسين عند الحاجة.`;

function logGatewayError(scope: string, error: unknown) {
  if (error instanceof GatewayError) {
    console.error(scope, {
      code: error.code,
      httpStatus: error.httpStatus,
      outcome: error.outcome,
      recovery: error.recovery,
      ids: error.ids,
    });
  } else {
    console.error(scope, error);
  }
}

export async function explainLesson(file: File): Promise<Lesson> {
  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const media =
      file.type === "application/pdf"
        ? {
            type: "input_file" as const,
            filename: file.name || "lesson.pdf",
            file_data: `data:application/pdf;base64,${base64}`,
          }
        : {
            type: "input_image" as const,
            detail: "high" as const,
            image_url: `data:${file.type};base64,${base64}`,
          };

    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: lessonPrompt,
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: "حلّل الدرس المرفق وأعد JSON فقط وفق المخطط المطلوب.",
            },
            media,
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "arabic_whiteboard_lesson",
          schema: lessonJsonSchema,
          strict: true,
        },
      },
      reasoning: { effort: "medium" },
    });

    let output = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") output += event.delta;
      if (event.type === "response.incomplete") {
        throw new Error("Lesson generation did not complete");
      }
      if (event.type === "response.refusal.done") {
        throw new Error("Lesson generation was refused");
      }
    }

    return lessonSchema.parse(JSON.parse(output));
  } catch (error) {
    logGatewayError("Lesson analysis failed", error);
    throw serviceError(error, "تعذّر فهم هذا الملف وتحويله إلى درس.");
  }
}

function pcmToWav(bytes: Uint8Array, sampleRate: number): Uint8Array {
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
              text: `اقرأ النص التالي بالعربية الفصحى بصوت معلم هادئ وواضح، بنبرة طبيعية وتوقفات قصيرة بين الجمل. لا تقرأ هذه التعليمات.\n\n${text}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          languageCode: "ar",
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Sadachbia" } },
        },
      },
    });

    const bytes = new Uint8Array(await audio.arrayBuffer());
    const isPcm = /pcm|l16/i.test(audio.contentType);
    const rateMatch = /rate=(\d+)/i.exec(audio.contentType);
    const output = isPcm ? pcmToWav(bytes, Number(rateMatch?.[1] ?? 24000)) : bytes;

    return {
      audio: Buffer.from(output).toString("base64"),
      contentType: isPcm ? "audio/wav" : audio.contentType || "audio/wav",
    };
  } catch (error) {
    logGatewayError("Arabic narration failed", error);
    throw serviceError(error, "تعذّر تجهيز الصوت لهذه الجملة.");
  }
}
