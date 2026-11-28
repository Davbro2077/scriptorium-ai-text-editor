"use client";

import React, { useState, useMemo } from "react";
import { diffWordsWithSpace } from "diff";
import {
  Columns2,
  BookOpen,
  PenLine,
  ListTree,
  Copy,
  Check,
  Download,
  FileText,
  Sparkles,
  Tag,
  Lightbulb,
  ArrowUpRight,
} from "lucide-react";
import { VirtualFile, ExtractedMetadata } from "@/types/workspace";
import SkeletonLoader from "./SkeletonLoader";

export type ViewerMode = "diff" | "preview" | "edit" | "plan";

interface DocumentViewerProps {
  file: VirtualFile | null;
  allFiles: VirtualFile[];
  metadata: ExtractedMetadata;
  viewMode: ViewerMode;
  onChangeViewMode: (mode: ViewerMode) => void;
  onUpdateFileContent: (fileId: string, newContent: string) => void;
  onSelectFileByPath: (path: string) => void;
  isProcessing: boolean;
  estimatedSecondsLeft: number;
}

/**
 * Простой и чистый рендер Markdown в журнальной типографике
 */
function renderEditorialMarkdown(content: string): React.ReactNode {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let paragraphBuffer: string[] = [];

  const flushParagraph = (keyPrefix: string) => {
    if (paragraphBuffer.length > 0) {
      const text = paragraphBuffer.join(" ");
      elements.push(
        <p key={keyPrefix} className="mb-5 leading-[1.85] text-[#1C1B18]">
          {text}
        </p>
      );
      paragraphBuffer = [];
    }
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph(`p_${index}`);
      return;
    }

    if (trimmed.startsWith("# ")) {
      flushParagraph(`p_before_h1_${index}`);
      elements.push(
        <h1
          key={`h1_${index}`}
          className="text-3xl font-serif font-bold text-[#141311] mt-4 mb-5 tracking-tight"
        >
          {trimmed.slice(2)}
        </h1>
      );
      return;
    }

    if (trimmed.startsWith("## ")) {
      flushParagraph(`p_before_h2_${index}`);
      elements.push(
        <h2
          key={`h2_${index}`}
          className="text-2xl font-serif font-semibold text-[#1C1B18] mt-8 mb-3.5 pb-2 border-b border-[#E5DEC9]"
        >
          {trimmed.slice(3)}
        </h2>
      );
      return;
    }

    if (trimmed.startsWith("### ")) {
      flushParagraph(`p_before_h3_${index}`);
      elements.push(
        <h3
          key={`h3_${index}`}
          className="text-xl font-serif font-semibold text-[#1C1B18] mt-6 mb-2.5"
        >
          {trimmed.slice(4)}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith("> ")) {
      flushParagraph(`p_before_quote_${index}`);
      elements.push(
        <blockquote
          key={`quote_${index}`}
          className="pl-4 py-1 my-4 border-l-3 border-[#0D9488] italic text-[#57534E] bg-[#FAF7F2] rounded-r-xl"
        >
          {trimmed.slice(2)}
        </blockquote>
      );
      return;
    }

    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      flushParagraph(`p_before_li_${index}`);
      elements.push(
        <div
          key={`li_${index}`}
          className="flex items-start gap-2.5 mb-2 pl-2 text-[#1C1B18]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488] mt-2.5 shrink-0" />
          <span className="leading-[1.8]">{trimmed.slice(2)}</span>
        </div>
      );
      return;
    }

    paragraphBuffer.push(trimmed);
  });

  flushParagraph("p_final");
  return elements;
}

export default function DocumentViewer({
  file,
  allFiles,
  metadata,
  viewMode,
  onChangeViewMode,
  onUpdateFileContent,
  onSelectFileByPath,
  isProcessing,
  estimatedSecondsLeft,
}: DocumentViewerProps) {
  const [copied, setCopied] = useState(false);

  const wordDiffParts = useMemo(() => {
    if (!file) return [];
    const baseText = file.originalContent || "";
    const targetText = file.currentContent || "";
    return diffWordsWithSpace(baseText, targetText);
  }, [file]);

  const diffStats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const part of wordDiffParts) {
      const count = part.value.trim() ? part.value.trim().split(/\s+/).length : 0;
      if (part.added) added += count;
      if (part.removed) removed += count;
    }
    return { added, removed };
  }, [wordDiffParts]);

  const handleCopyContent = async () => {
    if (!file) return;
    await navigator.clipboard.writeText(file.currentContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSingleFile = () => {
    if (!file) return;
    const blob = new Blob([file.currentContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isProcessing) {
    return <SkeletonLoader estimatedSecondsLeft={estimatedSecondsLeft} />;
  }

  return (
    <div
      className="h-full flex flex-col bg-[#FAF7F2] min-w-0"
      data-testid="document-viewer-panel"
    >
      {/* Верхняя панель управления режимами просмотра */}
      <div className="px-6 py-3 bg-[#F3EFE6] border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
        {/* Информация об активном файле */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#FFFFFF] border border-[#D4CBB8] flex items-center justify-center text-[#0D9488] shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          {file ? (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  className="text-sm font-mono font-semibold text-[#1C1B18] truncate"
                  data-testid="active-file-path"
                >
                  {file.path}
                </h2>
                {file.status === "modified" && (
                  <span className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                    Изменён
                  </span>
                )}
                {(file.status === "new" || file.status === "split_part") && (
                  <span className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]">
                    Новый
                  </span>
                )}
                {file.status === "split_source" && (
                  <span className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-[#E0F2FE] text-[#075985] border border-[#BAE6FD]">
                    Разделён на {file.splitCount || 2} частей
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#57534E] font-mono">
                {file.wordCount.toLocaleString("ru-RU")} слов •{" "}
                {file.charCount.toLocaleString("ru-RU")} симв. • ~{file.estimatedTokens} токенов
              </p>
            </div>
          ) : (
            <span className="text-sm text-[#57534E]">Файл не выбран</span>
          )}
        </div>

        {/* Переключатель режимов: Side-by-Side Diff / Чистое превью / Ручной редактор / План */}
        <div className="flex items-center gap-1.5 bg-[#EAE4D7] p-1 rounded-xl border border-[#D4CBB8]">
          <button
            type="button"
            onClick={() => onChangeViewMode("diff")}
            data-testid="view-mode-diff-btn"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              viewMode === "diff"
                ? "bg-[#FFFFFF] text-[#0F766E] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1B18]"
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Было / Стало (Diff)
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode("preview")}
            data-testid="view-mode-preview-btn"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              viewMode === "preview"
                ? "bg-[#FFFFFF] text-[#0F766E] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1B18]"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Чистое превью
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode("edit")}
            data-testid="view-mode-edit-btn"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              viewMode === "edit"
                ? "bg-[#FFFFFF] text-[#0F766E] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1B18]"
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            Ручная правка
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode("plan")}
            data-testid="view-mode-plan-btn"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              viewMode === "plan"
                ? "bg-[#FFFFFF] text-[#0F766E] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1B18]"
            }`}
          >
            <ListTree className="w-3.5 h-3.5" />
            План и сущности
          </button>
        </div>

        {/* Быстрые действия над текущим файлом */}
        {file && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyContent}
              data-testid="copy-file-content-btn"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-[#E6F6F4] border border-[#D4CBB8] text-xs font-medium text-[#1C1B18] transition-colors"
              title="Скопировать текст файла"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                  <span>Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#57534E]" />
                  <span>Копировать</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadSingleFile}
              data-testid="download-single-file-btn"
              className="p-1.5 rounded-xl bg-[#FFFFFF] hover:bg-[#E6F6F4] border border-[#D4CBB8] text-[#57534E] hover:text-[#0D9488] transition-colors"
              title="Скачать этот файл"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Основная область просмотра */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        {viewMode === "plan" ? (
          <div
            className="max-w-4xl mx-auto space-y-6"
            data-testid="plan-and-entities-view"
          >
            <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5DEC9] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 text-[#0D9488]" />
                  <h3 className="text-xl font-serif font-bold text-[#1C1B18]">
                    План по содержанию и структура проекта
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#57534E]">
                  Всего файлов: {allFiles.length}
                </span>
              </div>

              {metadata.outline.length > 0 ? (
                <div className="divide-y divide-[#F3EFE6]">
                  {metadata.outline.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="py-3 flex items-center justify-between gap-4"
                      style={{ paddingLeft: `${Math.max(0, item.level - 1) * 18}px` }}
                    >
                      <div>
                        <p className="text-sm font-serif font-semibold text-[#1C1B18]">
                          {idx + 1}. {item.title}
                        </p>
                        {item.summary && (
                          <p className="text-xs text-[#57534E] mt-0.5">{item.summary}</p>
                        )}
                      </div>
                      {item.targetFilePath && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectFileByPath(item.targetFilePath!);
                            onChangeViewMode("preview");
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F2] hover:bg-[#E6F6F4] text-[#0D9488] border border-[#E5DEC9] text-xs font-mono shrink-0"
                        >
                          <span>{item.targetFilePath}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#57534E]">
                  Нажмите шаблон <strong>«Составить план и извлечь тезисы»</strong> в чате слева, чтобы Gemini 3.1 Flash Lite сформировал подробное оглавление, тезисы и сущности по всем загруженным документам.
                </p>
              )}
            </div>

            {/* Ключевые тезисы */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5DEC9] shadow-xs space-y-3">
                <div className="flex items-center gap-2 text-[#0D9488]">
                  <Lightbulb className="w-4 h-4" />
                  <h4 className="text-base font-serif font-bold text-[#1C1B18]">
                    Ключевые тезисы
                  </h4>
                </div>
                {metadata.theses.length > 0 ? (
                  <ul className="space-y-2 text-sm text-[#1C1B18]">
                    {metadata.theses.map((thesis, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488] mt-2 shrink-0" />
                        <span className="leading-relaxed">{thesis}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#8C857B]">
                    Тезисы появятся после запуска анализа или корректуры в чате.
                  </p>
                )}
              </div>

              {/* Сущности и ключевые слова */}
              <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5DEC9] shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-[#0D9488]">
                  <Tag className="w-4 h-4" />
                  <h4 className="text-base font-serif font-bold text-[#1C1B18]">
                    Извлечённые сущности и ключевые слова
                  </h4>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                    Термины и сущности:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {metadata.entities.length > 0 ? (
                      metadata.entities.map((ent, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-[#E6F6F4] text-[#0F766E] border border-[#99F6E4] text-xs font-medium"
                        >
                          {ent}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[#8C857B]">Не извлечены</span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                    Ключевые слова:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {metadata.keywords.length > 0 ? (
                      metadata.keywords.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-[#F3EFE6] text-[#57534E] border border-[#D4CBB8] text-xs"
                        >
                          #{kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[#8C857B]">Не извлечены</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : !file ? (
          <div className="h-full flex items-center justify-center text-center p-12">
            <div className="max-w-md space-y-3">
              <BookOpen className="w-10 h-10 text-[#0D9488] mx-auto opacity-80" />
              <h3 className="text-xl font-serif font-bold text-[#1C1B18]">
                Выберите файл в дереве слева
              </h3>
              <p className="text-sm text-[#57534E]">
                Загрузите свои файлы, папку или ZIP-архив, чтобы сравнить изменения в режиме «Было / Стало» или отредактировать текст.
              </p>
            </div>
          </div>
        ) : viewMode === "diff" ? (
          /* Режим Side-by-Side Diff (Две колонки «Было / Стало» с подсветкой правок) */
          <div className="space-y-4 max-w-6xl mx-auto" data-testid="side-by-side-diff-view">
            {/* Плашка сводки изменений */}
            <div className="px-5 py-3 rounded-2xl bg-[#FFFFFF] border border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Columns2 className="w-4 h-4 text-[#0D9488]" />
                <span className="font-medium text-[#1C1B18]">
                  Режим сравнения Side-by-Side («Было / Стало»)
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono">
                <span className="px-2.5 py-0.5 rounded-md bg-[#FEE2E2] text-[#991B1B]">
                  −{diffStats.removed} слов удалено
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-[#DCFCE7] text-[#166534]">
                  +{diffStats.added} слов добавлено
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Колонка БЫЛО (Исходник) */}
              <div
                className="rounded-2xl bg-[#FFFFFF] border border-[#E5DEC9] shadow-xs overflow-hidden flex flex-col"
                data-testid="diff-column-before"
              >
                <div className="px-5 py-3 bg-[#F3EFE6] border-b border-[#E5DEC9] flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                    Было (Исходный текст)
                  </span>
                  <span className="text-[11px] font-mono text-[#8C857B]">
                    {file.originalContent ? "Оригинал" : "Новый созданный файл"}
                  </span>
                </div>
                <div className="p-6 md:p-8 editorial-prose whitespace-pre-wrap leading-[1.85] text-[17px]">
                  {file.originalContent ? (
                    wordDiffParts.map((part, idx) => {
                      if (part.added) return null;
                      if (part.removed) {
                        return (
                          <span
                            key={idx}
                            className="bg-[#FEE2E2] text-[#991B1B] line-through decoration-[#991B1B]/70 px-1 py-0.5 rounded"
                          >
                            {part.value}
                          </span>
                        );
                      }
                      return <span key={idx}>{part.value}</span>;
                    })
                  ) : (
                    <span className="text-sm italic text-[#8C857B]">
                      Этот файл был создан моделью Gemini 3.1 Flash Lite (исходный текст отсутствовал).
                    </span>
                  )}
                </div>
              </div>

              {/* Колонка СТАЛО (После обработки ИИ / ручной правки) */}
              <div
                className="rounded-2xl bg-[#FFFFFF] border border-[#99F6E4] shadow-xs overflow-hidden flex flex-col"
                data-testid="diff-column-after"
              >
                <div className="px-5 py-3 bg-[#E6F6F4] border-b border-[#99F6E4] flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                    Стало (Обработанный документ)
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeViewMode("edit")}
                    className="text-[11px] font-medium text-[#0D9488] hover:underline flex items-center gap-1"
                  >
                    <PenLine className="w-3 h-3" />
                    Подправить вручную
                  </button>
                </div>
                <div className="p-6 md:p-8 editorial-prose whitespace-pre-wrap leading-[1.85] text-[17px]">
                  {wordDiffParts.map((part, idx) => {
                    if (part.removed) return null;
                    if (part.added) {
                      return (
                        <span
                          key={idx}
                          className="bg-[#DCFCE7] text-[#166534] px-1 py-0.5 rounded font-medium"
                        >
                          {part.value}
                        </span>
                      );
                    }
                    return <span key={idx}>{part.value}</span>;
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : viewMode === "preview" ? (
          /* Режим Чистое превью (Крупная журнальная типографика для комфортного чтения) */
          <div
            className="max-w-3xl mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E5DEC9] shadow-xs p-8 md:p-14"
            data-testid="clean-preview-view"
          >
            <article className="editorial-prose">
              {renderEditorialMarkdown(file.currentContent)}
            </article>
          </div>
        ) : (
          /* Режим Ручная правка перед скачиванием ZIP-архива */
          <div
            className="max-w-4xl mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E5DEC9] shadow-xs overflow-hidden flex flex-col h-[calc(100vh-220px)] min-h-[420px]"
            data-testid="manual-editor-view"
          >
            <div className="px-5 py-3 bg-[#F3EFE6] border-b border-[#E5DEC9] flex items-center justify-between text-xs text-[#57534E]">
              <span>
                Режим ручной редактуры • Все изменения автоматически сохраняются в проект и войдут в итоговый ZIP-архив
              </span>
              <span className="font-mono text-[#0D9488]">Автосохранение включено</span>
            </div>
            <textarea
              value={file.currentContent}
              onChange={(e) => onUpdateFileContent(file.id, e.target.value)}
              data-testid="manual-editor-textarea"
              className="flex-1 w-full p-8 editorial-prose bg-[#FFFFFF] text-[#1C1B18] focus:outline-none resize-none leading-[1.85]"
              placeholder="Введите или отредактируйте текст документа..."
            />
          </div>
        )}
      </div>
    </div>
  );
}
