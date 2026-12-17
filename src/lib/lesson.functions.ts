
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const analyzeLessonText = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ text: z.string().min(40).max(30000) }).parse(input)
  )
  .handler(async ({ data }) => {
    const { explainLessonText, creditErrorMessage } = await import("./lesson.server");

    try {
      return await explainLessonText(data.text);
    } catch (error) {
      return {
        error:
          error instanceof Error && error.message === creditErrorMessage
            ? creditErrorMessage
            : "تعذّر تحليل الدرس. حاول مرة أخرى.",
      };
    }
  });

export const synthesizeNarration = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ text: z.string().min(8).max(600) }).parse(input)
  )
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
