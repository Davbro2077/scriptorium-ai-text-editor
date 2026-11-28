import JSZip from "jszip";
import mammoth from "mammoth";
import { VirtualFile, FileStatus } from "@/types/workspace";

export const MAX_FILES_PER_SESSION = 50;
export const MAX_TOTAL_BYTES = 20 * 1024 * 1024; // 20 MB

const SUPPORTED_TEXT_EXTENSIONS = new Set([
  "md",
  "markdown",
  "txt",
  "json",
  "yaml",
  "yml",
  "csv",
  "html",
  "htm",
  "xml",
  "log",
  "rst",
  "tex",
  "js",
  "ts",
  "tsx",
  "jsx",
  "py",
  "css",
]);

export function calculateTextMetrics(content: string): {
  wordCount: number;
  charCount: number;
  estimatedTokens: number;
} {
  const normalized = content.trim();
  const charCount = content.length;
  const wordCount = normalized ? normalized.split(/\s+/).length : 0;
  // ~3.6 символов на токен для смешанного русско-английского текста
  const estimatedTokens = Math.max(1, Math.ceil(charCount / 3.6));
  return { wordCount, charCount, estimatedTokens };
}

export function createVirtualFile(
  path: string,
  content: string,
  status: FileStatus = "original",
  extra?: Partial<VirtualFile>
): VirtualFile {
  const cleanPath = path.replace(/\\/g, "/").replace(/^\/+/, "");
  const parts = cleanPath.split("/");
  const name = parts[parts.length - 1] || cleanPath;
  const metrics = calculateTextMetrics(content);

  return {
    id: extra?.id || `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    path: cleanPath,
    name,
    originalContent: extra?.originalContent !== undefined ? extra.originalContent : content,
    currentContent: content,
    status,
    splitCount: extra?.splitCount,
    parentFileId: extra?.parentFileId,
    wordCount: metrics.wordCount,
    charCount: metrics.charCount,
    estimatedTokens: metrics.estimatedTokens,
    updatedAt: Date.now(),
  };
}

function getExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx === -1) return "";
  return filename.slice(idx + 1).toLowerCase();
}

export function isSupportedFile(filename: string): boolean {
  const base = filename.split("/").pop() || filename;
  if (base.startsWith(".") || base.startsWith("~$") || filename.includes("__MACOSX")) {
    return false;
  }
  const ext = getExtension(base);
  return SUPPORTED_TEXT_EXTENSIONS.has(ext) || ext === "docx" || ext === "zip";
}

async function extractDocxText(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value.trim();
  } catch (err) {
    console.error("Ошибка чтения DOCX:", err);
    return "[Не удалось извлечь текст из DOCX файла]";
  }
}

export async function parseUploadedItems(
  fileList: File[]
): Promise<{ files: VirtualFile[]; warnings: string[] }> {
  const parsedFiles: VirtualFile[] = [];
  const warnings: string[] = [];
  let totalBytes = 0;

  for (const file of fileList) {
    const relativePath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const ext = getExtension(file.name);

    if (ext === "zip") {
      try {
        const buffer = await file.arrayBuffer();
        const zip = await JSZip.loadAsync(buffer);
        const entries = Object.values(zip.files).filter((entry) => !entry.dir);

        for (const entry of entries) {
          if (parsedFiles.length >= MAX_FILES_PER_SESSION) {
            warnings.push(
              `Достигнут лимит в ${MAX_FILES_PER_SESSION} файлов за сессию. Остальные файлы пропущены.`
            );
            break;
          }
          if (!isSupportedFile(entry.name)) continue;

          const entryExt = getExtension(entry.name);
          let textContent = "";

          if (entryExt === "docx") {
            const arrBuf = await entry.async("arraybuffer");
            totalBytes += arrBuf.byteLength;
            textContent = await extractDocxText(arrBuf);
          } else {
            textContent = await entry.async("string");
            totalBytes += textContent.length;
          }

          if (totalBytes > MAX_TOTAL_BYTES) {
            warnings.push("Превышен максимальный объём текста сессии (20 МБ).");
            break;
          }

          parsedFiles.push(createVirtualFile(entry.name, textContent, "original"));
        }
      } catch (err) {
        console.error("Ошибка распаковки ZIP:", err);
        warnings.push(`Не удалось распаковать архив "${file.name}".`);
      }
      continue;
    }

    if (parsedFiles.length >= MAX_FILES_PER_SESSION) {
      warnings.push(
        `Достигнут лимит в ${MAX_FILES_PER_SESSION} файлов за сессию. Остальные файлы пропущены.`
      );
      break;
    }

    if (!isSupportedFile(relativePath)) {
      warnings.push(`Файл "${relativePath}" имеет неподдерживаемый формат и был пропущен.`);
      continue;
    }

    totalBytes += file.size;
    if (totalBytes > MAX_TOTAL_BYTES) {
      warnings.push("Превышен максимальный объём текста сессии (20 МБ).");
      break;
    }

    let content = "";
    if (ext === "docx") {
      const buf = await file.arrayBuffer();
      content = await extractDocxText(buf);
    } else {
      content = await file.text();
    }

    parsedFiles.push(createVirtualFile(relativePath, content, "original"));
  }

  return { files: parsedFiles, warnings };
}

export async function buildExportZipBlob(
  files: VirtualFile[],
  includeSplitSources = false
): Promise<Blob> {
  const zip = new JSZip();

  for (const file of files) {
    if (file.status === "split_source" && !includeSplitSources) {
      // Если файл был разделён на новые файлы, в итоговый архив по умолчанию кладём новые части
      continue;
    }
    zip.file(file.path, file.currentContent);
  }

  return await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}
