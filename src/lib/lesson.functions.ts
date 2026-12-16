import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const acceptedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

export const analyzeLessonFile = createServerFn({ method: "POST" })
  .inputValidator((input) => {
    if (!(input instanceof FormData)) throw new Error("الملف غير صالح.");
    const file = input.get("file");
    if (!(file instanceof File)) throw new Error("اختر ملف PDF أو صورة.");
    if (!acceptedTypes.has(file.type)) throw new Error("صيغة الملف غير مدعومة.");
    if (file.size === 0 || file.size > 15 * 1024 * 1024) {
      throw new Error("حجم الملف يجب أن يكون أقل من 15 ميجابايت.");
    }
    return { file };
  })
  .handler(async ({ data }) => {
    const { explainLesson, creditErrorMessage } = await import("./lesson.server");
    try {
      return await explainLesson(data.file);
    } catch (error) {
      return {
        error:
          error instanceof Error && error.message === creditErrorMessage
            ? creditErrorMessage
            : "تعذّر تحليل الدرس. جرّب ملفًا أوضح أو أعد المحاولة.",
      };
    }
  });

export const synthesizeNarration = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ text: z.string().min(8).max(600) }).parse(input))
  .handler(async ({ data }) => {
    const { synthesizeArabic, creditErrorMessage } = await import("./lesson.server");
    try {
      return await synthesizeArabic(data.text);
    } catch (error) {
      return {
        error:
          error instanceof Error && error.message === creditErrorMessage
            ? creditErrorMessage
            : "تعذّر تجهيز الصوت الآن. اضغط استكمال لإعادة المحاولة.",
      };
    }
  });
