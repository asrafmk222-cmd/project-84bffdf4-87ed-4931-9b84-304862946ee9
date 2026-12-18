
const MAX_CHUNK_LENGTH = 4500;

/**
 * يقسم الدرس الطويل إلى أجزاء متتابعة،
 * مع محاولة الحفاظ على الفقرات والجمل كاملة.
 */
export function splitLessonText(text: string): string[] {
  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();

  if (!normalized) return [];

  if (normalized.length <= MAX_CHUNK_LENGTH) {
    return [normalized];
  }

  const paragraphs = normalized
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let currentChunk = "";

  function addPart(part: string) {
    const cleaned = part.trim();
    if (!cleaned) return;

    const combined = currentChunk
      ? `${currentChunk}\n\n${cleaned}`
      : cleaned;

    if (combined.length <= MAX_CHUNK_LENGTH) {
      currentChunk = combined;
      return;
    }

    if (currentChunk) {
      chunks.push(currentChunk);
      currentChunk = "";
    }

    if (cleaned.length <= MAX_CHUNK_LENGTH) {
      currentChunk = cleaned;
      return;
    }

    const sentences = cleaned.split(/(?<=[.!؟؛])\s+/);
    let sentenceGroup = "";

    for (const sentence of sentences) {
      const candidate = sentenceGroup
        ? `${sentenceGroup} ${sentence}`
        : sentence;

      if (candidate.length <= MAX_CHUNK_LENGTH) {
        sentenceGroup = candidate;
        continue;
      }

      if (sentenceGroup) {
        chunks.push(sentenceGroup);
        sentenceGroup = "";
      }

      if (sentence.length <= MAX_CHUNK_LENGTH) {
        sentenceGroup = sentence;
        continue;
      }

      for (
        let index = 0;
        index < sentence.length;
        index += MAX_CHUNK_LENGTH
      ) {
        chunks.push(
          sentence.slice(index, index + MAX_CHUNK_LENGTH),
        );
      }
    }

    currentChunk = sentenceGroup;
  }

  for (const paragraph of paragraphs) {
    addPart(paragraph);
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks.filter(Boolean);
}
