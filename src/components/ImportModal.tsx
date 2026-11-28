"use client";

import React, { useState, useRef } from "react";
import {
  FileText,
  FolderOpen,
  FileArchive,
  Sparkles,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { VirtualFile } from "@/types/workspace";
import {
  parseUploadedItems,
  MAX_FILES_PER_SESSION,
  createVirtualFile,
} from "@/lib/file-processor";
import { getDemoProjectFiles } from "@/lib/storage";

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportFiles: (files: VirtualFile[], replaceExisting: boolean) => void;
  existingFileCount: number;
}

type ImportTab = "files" | "folder" | "zip" | "paste";

export default function ImportModal({
  isOpen,
  onClose,
  onImportFiles,
  existingFileCount,
}: ImportModalProps) {
  const [activeTab, setActiveTab] = useState<ImportTab>("files");
  const [stagedFiles, setStagedFiles] = useState<VirtualFile[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [pasteFileName, setPasteFileName] = useState("document.md");
  const [pasteContent, setPasteContent] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelection = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsParsing(true);
    setWarnings([]);
    try {
      const filesArray = Array.from(fileList);
      const result = await parseUploadedItems(filesArray);
      setStagedFiles((prev) => [...prev, ...result.files].slice(0, MAX_FILES_PER_SESSION));
      if (result.warnings.length > 0) {
        setWarnings(result.warnings);
      }
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFileSelection(e.dataTransfer.files);
    }
  };

  const handleLoadDemoProject = () => {
    const demoFiles = getDemoProjectFiles();
    onImportFiles(demoFiles, true);
    setStagedFiles([]);
    onClose();
  };

  const handleAddPastedFile = () => {
    if (!pasteContent.trim()) return;
    const cleanName = pasteFileName.trim() || "notes.md";
    const vFile = createVirtualFile(cleanName, pasteContent, "original");
    setStagedFiles((prev) => [...prev, vFile]);
    setPasteContent("");
  };

  const handleConfirmImport = () => {
    if (stagedFiles.length === 0) return;
    onImportFiles(stagedFiles, replaceExisting);
    setStagedFiles([]);
    setWarnings([]);
    onClose();
  };

  const totalWords = stagedFiles.reduce((acc, f) => acc + f.wordCount, 0);
  const totalTokens = stagedFiles.reduce((acc, f) => acc + f.estimatedTokens, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1B18]/45 backdrop-blur-[2px] p-4"
      data-testid="import-modal-backdrop"
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#FAF7F2] border border-[#E5DEC9] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        data-testid="import-modal"
      >
        {/* Шапка модального окна */}
        <div className="px-6 py-5 bg-[#F3EFE6] border-b border-[#E5DEC9] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E6F6F4] border border-[#99F6E4] flex items-center justify-center text-[#0D9488]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-serif font-bold text-[#1C1B18]">
                Импорт документов в рабочую студию
              </h2>
              <p className="text-xs text-[#57534E]">
                Загрузите один файл, целую папку или ZIP-архив (до 50 файлов / 20 МБ текста)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="close-import-modal-btn"
            className="p-2 rounded-lg text-[#57534E] hover:text-[#1C1B18] hover:bg-[#EAE4D7] transition-colors"
            aria-label="Закрыть окно импорта"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Переключатель вкладок */}
        <div className="px-6 pt-4 bg-[#FAF7F2] border-b border-[#E5DEC9] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("files")}
            data-testid="import-tab-files"
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-xl border-b-2 transition-colors ${
              activeTab === "files"
                ? "border-[#0D9488] text-[#0D9488] bg-[#FFFFFF]"
                : "border-transparent text-[#57534E] hover:text-[#1C1B18]"
            }`}
          >
            <FileText className="w-4 h-4" />
            Файлы (.md, .txt, .docx)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("folder")}
            data-testid="import-tab-folder"
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-xl border-b-2 transition-colors ${
              activeTab === "folder"
                ? "border-[#0D9488] text-[#0D9488] bg-[#FFFFFF]"
                : "border-transparent text-[#57534E] hover:text-[#1C1B18]"
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            Целая папка
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("zip")}
            data-testid="import-tab-zip"
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-xl border-b-2 transition-colors ${
              activeTab === "zip"
                ? "border-[#0D9488] text-[#0D9488] bg-[#FFFFFF]"
                : "border-transparent text-[#57534E] hover:text-[#1C1B18]"
            }`}
          >
            <FileArchive className="w-4 h-4" />
            ZIP-архив
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("paste")}
            data-testid="import-tab-paste"
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-xl border-b-2 transition-colors ${
              activeTab === "paste"
                ? "border-[#0D9488] text-[#0D9488] bg-[#FFFFFF]"
                : "border-transparent text-[#57534E] hover:text-[#1C1B18]"
            }`}
          >
            <Upload className="w-4 h-4" />
            Вставить текст
          </button>
        </div>

        {/* Тело модального окна */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {activeTab !== "paste" ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onDrop={handleDrop}
              className="border-2 border-dashed border-[#D4CBB8] hover:border-[#0D9488] rounded-2xl bg-[#FFFFFF] p-8 text-center transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".md,.markdown,.txt,.docx,.json,.yaml,.yml,.csv,.html,.zip"
                className="hidden"
                data-testid="file-upload-input"
                onChange={(e) => handleFileSelection(e.target.files)}
              />
              <input
                ref={folderInputRef}
                type="file"
                multiple
                // @ts-expect-error webkitdirectory is standard in modern browsers
                webkitdirectory="true"
                directory="true"
                className="hidden"
                data-testid="folder-upload-input"
                onChange={(e) => handleFileSelection(e.target.files)}
              />
              <input
                ref={zipInputRef}
                type="file"
                accept=".zip"
                className="hidden"
                data-testid="zip-upload-input"
                onChange={(e) => handleFileSelection(e.target.files)}
              />

              <div className="w-12 h-12 rounded-2xl bg-[#E6F6F4] text-[#0D9488] flex items-center justify-center mx-auto mb-3">
                {activeTab === "files" && <FileText className="w-6 h-6" />}
                {activeTab === "folder" && <FolderOpen className="w-6 h-6" />}
                {activeTab === "zip" && <FileArchive className="w-6 h-6" />}
              </div>

              <h3 className="text-base font-serif font-semibold text-[#1C1B18] mb-1">
                {activeTab === "files" && "Перетащите текстовые файлы сюда или выберите на диске"}
                {activeTab === "folder" && "Выберите папку с документацией, главами или заметками"}
                {activeTab === "zip" && "Загрузите ZIP-архив для автоматической распаковки дерева"}
              </h3>
              <p className="text-xs text-[#57534E] max-w-md mx-auto mb-5">
                Поддерживаются форматы Markdown (.md), TXT, Word (.docx), JSON, YAML, CSV, HTML и вложенные ZIP-архивы.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {activeTab === "files" && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="trigger-file-select-btn"
                    className="px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium transition-colors shadow-sm"
                  >
                    Выбрать файлы
                  </button>
                )}
                {activeTab === "folder" && (
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    data-testid="trigger-folder-select-btn"
                    className="px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium transition-colors shadow-sm"
                  >
                    Выбрать папку
                  </button>
                )}
                {activeTab === "zip" && (
                  <button
                    type="button"
                    onClick={() => zipInputRef.current?.click()}
                    data-testid="trigger-zip-select-btn"
                    className="px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium transition-colors shadow-sm"
                  >
                    Выбрать ZIP-архив
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLoadDemoProject}
                  data-testid="load-demo-project-btn"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3EFE6] hover:bg-[#EAE4D7] text-[#1C1B18] border border-[#D4CBB8] text-sm font-medium transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#0D9488]" />
                  Загрузить демо-проект (3 файла)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 bg-[#FFFFFF] p-5 rounded-2xl border border-[#E5DEC9]">
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium text-[#57534E]">Имя файла:</label>
                <input
                  type="text"
                  value={pasteFileName}
                  onChange={(e) => setPasteFileName(e.target.value)}
                  data-testid="paste-filename-input"
                  placeholder="chapter-01.md"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E5DEC9] text-sm font-mono text-[#1C1B18] focus:outline-none focus:border-[#0D9488]"
                />
              </div>
              <textarea
                rows={6}
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                data-testid="paste-content-textarea"
                placeholder="Вставьте сюда текст технической документации, статьи или расшифровку лекции..."
                className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DEC9] text-sm text-[#1C1B18] focus:outline-none focus:border-[#0D9488]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddPastedFile}
                  data-testid="add-pasted-file-btn"
                  disabled={!pasteContent.trim()}
                  className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-40 text-white text-sm font-medium transition-colors"
                >
                  Добавить файл в список
                </button>
              </div>
            </div>
          )}

          {isParsing && (
            <div className="p-4 rounded-xl bg-[#E6F6F4] border border-[#99F6E4] text-sm text-[#0F766E] flex items-center gap-2">
              <Sparkles className="w-4 h-4 animate-spin" />
              Чтение и распаковка файлов...
            </div>
          )}

          {warnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-xs text-[#92400E] space-y-1">
              {warnings.map((w, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Список подготовленных к импорту файлов */}
          {stagedFiles.length > 0 && (
            <div className="space-y-2.5" data-testid="staged-files-list">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span className="font-semibold text-[#1C1B18]">
                  Готово к импорту: {stagedFiles.length} файл(ов)
                </span>
                <span className="font-mono">
                  {totalWords.toLocaleString("ru-RU")} слов • ~{totalTokens.toLocaleString("ru-RU")} токенов
                </span>
              </div>
              <div className="max-h-44 overflow-y-auto rounded-xl border border-[#E5DEC9] bg-[#FFFFFF] divide-y divide-[#F3EFE6]">
                {stagedFiles.map((file, index) => (
                  <div
                    key={file.id}
                    className="px-3.5 py-2 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                      <span className="font-mono text-[#1C1B18] truncate">{file.path}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-[#8C857B]">
                      <span>{file.wordCount} сл.</span>
                      <button
                        type="button"
                        onClick={() =>
                          setStagedFiles((prev) => prev.filter((_, i) => i !== index))
                        }
                        className="text-[#8C857B] hover:text-[#991B1B]"
                        title="Убрать из списка"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {existingFileCount > 0 && stagedFiles.length > 0 && (
            <label className="flex items-center gap-2 text-xs text-[#57534E] cursor-pointer">
              <input
                type="checkbox"
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
                className="rounded border-[#D4CBB8] text-[#0D9488] focus:ring-[#0D9488]"
              />
              Заменить текущие файлы проекта ({existingFileCount}) новыми файлами
            </label>
          )}
        </div>

        {/* Подвал модального окна */}
        <div className="px-6 py-4 bg-[#F3EFE6] border-t border-[#E5DEC9] flex items-center justify-between">
          <button
            type="button"
            onClick={handleLoadDemoProject}
            className="text-xs font-medium text-[#0D9488] hover:underline flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Быстрый старт: демо-архив (Техдок + Лекция + Книга)
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#D4CBB8] bg-[#FFFFFF] text-xs font-medium text-[#57534E] hover:text-[#1C1B18] transition-colors"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={stagedFiles.length === 0}
              data-testid="confirm-import-btn"
              className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-40 text-white text-xs font-semibold transition-colors shadow-sm"
            >
              Импортировать в проект ({stagedFiles.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
