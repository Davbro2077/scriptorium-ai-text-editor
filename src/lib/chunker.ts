export interface TextChunk {
  index: number;
  total: number;
  content: string;
  headingContext: string;
}

export const DEFAULT_MAX_CHUNK_CHARS = 16000;

/**
 * Разбивает длинный документ на смысловые чанки по заголовкам Markdown и абзацам,
 * не разрывая предложения и блоки кода.
 */
export function chunkTextBySemantics(
  text: string,
  maxChunkChars: number = DEFAULT_MAX_CHUNK_CHARS
): TextChunk[] {
  const normalized = text.replace(/\r\n/g, "\n");
  if (normalized.length <= maxChunkChars) {
    return [
      {
        index: 0,
        total: 1,
        content: normalized,
        headingContext: extractFirstHeading(normalized),
      },
    ];
  }

  // Делим по двойным переносам строк (абзацам/блокам)
  const blocks = normalized.split(/\n{2,}/);
  const rawChunks: { content: string; heading: string }[] = [];

  let currentBuffer = "";
  let currentHeading = "Начало документа";

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    const headingMatch = trimmed.match(/^(#{1,3}\s+.+|(?:Глава|Раздел|Часть)\s+\d+[^\n]*)/i);
    if (headingMatch) {
      currentHeading = headingMatch[1].replace(/^#+\s*/, "").trim();
    }

    if (
      currentBuffer.length > 0 &&
      currentBuffer.length + trimmed.length + 2 > maxChunkChars
    ) {
      rawChunks.push({
        content: currentBuffer.trim(),
        heading: currentHeading,
      });
      currentBuffer = trimmed;
    } else {
      currentBuffer = currentBuffer ? `${currentBuffer}\n\n${trimmed}` : trimmed;
    }
  }

  if (currentBuffer.trim()) {
    rawChunks.push({
      content: currentBuffer.trim(),
      heading: currentHeading,
    });
  }

  return rawChunks.map((item, idx) => ({
    index: idx,
    total: rawChunks.length,
    content: item.content,
    headingContext: item.heading,
  }));
}

function extractFirstHeading(text: string): string {
  const match = text.match(/^(?:#{1,3}\s+(.+)|((?:Глава|Раздел|Часть)\s+\d+[^\n]*))/im);
  if (!match) return "Основной раздел";
  return (match[1] || match[2] || "Основной раздел").trim();
}

/**
 * Оценка времени обработки (ETA в секундах) для отображения в скелетон-лоадере
 */
export function estimateProcessingSeconds(totalTokens: number, fileCount: number): number {
  const baseSeconds = 2;
  const tokenSeconds = Math.ceil(totalTokens / 2500);
  const fileOverhead = Math.ceil(fileCount * 0.6);
  return Math.max(3, Math.min(45, baseSeconds + tokenSeconds + fileOverhead));
}
