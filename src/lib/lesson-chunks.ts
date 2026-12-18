
const MAX_CHUNK_LENGTH = 3500;

const MIN_CHUNK_LENGTH = 1200;

/**
 * تقسيم الدرس إلى أجزاء متتابعة مع الحفاظ
 * على الفقرات والجمل قدر الإمكان.
 */
export function splitLessonText(text: string): string[] {
  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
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
  let current = "";

  function pushCurrent() {
    if (current.trim()) {
      chunks.push(current.trim());
      current = "";
    }
  }

  function addSentence(sentence: string) {
    const cleaned = sentence.trim();
    if (!cleaned) return;

    const candidate = current
      ? `${current} ${cleaned}`
      : cleaned;

    if (candidate.length <= MAX_CHUNK_LENGTH) {
      current = candidate;
      return;
    }

    if (current.length >= MIN_CHUNK_LENGTH) {
      pushCurrent();
    }

    if (cleaned.length <= MAX_CHUNK_LENGTH) {
      current = cleaned;
      return;
    }

    for (
      let index = 0;
      index < cleaned.length;
      index += MAX_CHUNK_LENGTH
    ) {
      const piece = cleaned.slice(
        index,
        index + MAX_CHUNK_LENGTH,
      );

      if (piece.length === MAX_CHUNK_LENGTH) {
        chunks.push(piece);
      } else {
        current = piece;
      }
    }
  }

  for (const paragraph of paragraphs) {
    const paragraphCandidate = current
      ? `${current}\n\n${paragraph}`
      : paragraph;

    if (paragraphCandidate.length <= MAX_CHUNK_LENGTH) {
      current = paragraphCandidate;
      continue;
    }

    const sentences = paragraph.match(
      /[^.!؟؛\n]+(?:[.!؟؛]+|$)/g,
    ) ?? [paragraph];

    for (const sentence of sentences) {
      addSentence(sentence);
    }

    if (current.length >= MIN_CHUNK_LENGTH) {
      pushCurrent();
    }
  }

  pushCurrent();

  return chunks.filter((chunk) => chunk.trim().length > 0);
}
