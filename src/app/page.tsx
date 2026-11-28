"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  BookOpen,
  Download,
  FolderPlus,
  History,
  KeyRound,
  Sparkles,
  Plus,
  Trash2,
  X,
  CheckCircle2,
} from "lucide-react";
import {
  VirtualFile,
  WorkspaceSession,
  PromptTemplate,
  ProcessApiResponse,
  OperationsSummary,
} from "@/types/workspace";
import {
  calculateTextMetrics,
  createVirtualFile,
  buildExportZipBlob,
} from "@/lib/file-processor";
import {
  createNewSession,
  getDemoProjectFiles,
  saveSessionToDB,
  loadAllSessionsFromDB,
  deleteSessionFromDB,
  getActiveSessionId,
  loadPromptTemplates,
  savePromptTemplates,
  getStoredApiKey,
  setStoredApiKey,
} from "@/lib/storage";
import { estimateProcessingSeconds } from "@/lib/chunker";
import ImportModal from "@/components/ImportModal";
import FileTree from "@/components/FileTree";
import ChatPanel from "@/components/ChatPanel";
import DocumentViewer, { ViewerMode } from "@/components/DocumentViewer";

export default function ScriptoriumWorkspacePage() {
  const [sessions, setSessions] = useState<WorkspaceSession[]>([]);
  const [currentSession, setCurrentSession] = useState<WorkspaceSession>(() =>
    createNewSession("Редакция документации и лекций", getDemoProjectFiles())
  );
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewerMode>("diff");

  // Всплывающее модальное окно импорта файлов открыто при старте новой задачи
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState<boolean>(false);

  const [templates, setTemplates] = useState<PromptTemplate[]>([]);
  const [customApiKey, setCustomApiKey] = useState<string>("");
  const [apiKeySavedToast, setApiKeySavedToast] = useState<boolean>(false);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [estimatedSecondsLeft, setEstimatedSecondsLeft] = useState<number>(4);

  // Инициализация из IndexedDB и LocalStorage
  useEffect(() => {
    setTemplates(loadPromptTemplates());
    setCustomApiKey(getStoredApiKey());

    let mounted = true;
    loadAllSessionsFromDB().then((savedSessions) => {
      if (!mounted) return;
      if (savedSessions.length > 0) {
        setSessions(savedSessions);
        const activeId = getActiveSessionId();
        const found =
          savedSessions.find((s) => s.id === activeId) || savedSessions[0];
        setCurrentSession(found);
        if (found.files.length > 0) {
          setSelectedFileId(found.files[0].id);
        }
      } else {
        const initial = createNewSession(
          "Редакция документации и лекций",
          getDemoProjectFiles()
        );
        setCurrentSession(initial);
        setSessions([initial]);
        if (initial.files.length > 0) {
          setSelectedFileId(initial.files[0].id);
        }
        saveSessionToDB(initial);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  // Таймер обратного отсчёта ETA во время работы ИИ
  useEffect(() => {
    if (!isProcessing) return;
    const interval = setInterval(() => {
      setEstimatedSecondsLeft((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isProcessing]);

  const persistSession = useCallback((updated: WorkspaceSession) => {
    setCurrentSession(updated);
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      const next = exists
        ? prev.map((s) => (s.id === updated.id ? updated : s))
        : [updated, ...prev];
      return next.sort((a, b) => b.updatedAt - a.updatedAt);
    });
    saveSessionToDB(updated);
  }, []);

  const selectedFile =
    currentSession.files.find((f) => f.id === selectedFileId) ||
    currentSession.files[0] ||
    null;

  // Импорт новых файлов из модального окна
  const handleImportFiles = (newFiles: VirtualFile[], replaceExisting: boolean) => {
    const mergedFiles = replaceExisting
      ? newFiles
      : [...currentSession.files, ...newFiles];

    const updated: WorkspaceSession = {
      ...currentSession,
      title:
        newFiles.length > 0
          ? `Проект: ${newFiles[0].name} (+${mergedFiles.length - 1})`
          : currentSession.title,
      updatedAt: Date.now(),
      files: mergedFiles,
    };

    persistSession(updated);
    if (newFiles.length > 0) {
      setSelectedFileId(newFiles[0].id);
    }
  };

  // Создание новой задачи (открывает модальное окно импорта)
  const handleStartNewTask = () => {
    const fresh = createNewSession(
      `Сессия от ${new Date().toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      })}`,
      []
    );
    persistSession(fresh);
    setSelectedFileId(null);
    setIsImportModalOpen(true);
  };

  const handleDeleteFile = (fileId: string) => {
    const remaining = currentSession.files.filter((f) => f.id !== fileId);
    const updated: WorkspaceSession = {
      ...currentSession,
      updatedAt: Date.now(),
      files: remaining,
    };
    persistSession(updated);
    if (selectedFileId === fileId) {
      setSelectedFileId(remaining[0]?.id || null);
    }
  };

  const handleRevertFile = (fileId: string) => {
    const updatedFiles = currentSession.files.map((f) => {
      if (f.id !== fileId) return f;
      const metrics = calculateTextMetrics(f.originalContent);
      return {
        ...f,
        currentContent: f.originalContent,
        status: "original" as const,
        wordCount: metrics.wordCount,
        charCount: metrics.charCount,
        estimatedTokens: metrics.estimatedTokens,
        updatedAt: Date.now(),
      };
    });

    persistSession({
      ...currentSession,
      updatedAt: Date.now(),
      files: updatedFiles,
    });
  };

  // Ручная правка текста в редакторе
  const handleUpdateFileContent = (fileId: string, newContent: string) => {
    const updatedFiles = currentSession.files.map((f) => {
      if (f.id !== fileId) return f;
      const metrics = calculateTextMetrics(newContent);
      const nextStatus =
        f.status === "new" || f.status === "split_part"
          ? f.status
          : newContent !== f.originalContent
          ? ("modified" as const)
          : ("original" as const);

      return {
        ...f,
        currentContent: newContent,
        status: nextStatus,
        wordCount: metrics.wordCount,
        charCount: metrics.charCount,
        estimatedTokens: metrics.estimatedTokens,
        updatedAt: Date.now(),
      };
    });

    persistSession({
      ...currentSession,
      updatedAt: Date.now(),
      files: updatedFiles,
    });
  };

  // Отправка сообщения в чат Gemini 3.1 Flash Lite
  const handleSendMessage = async (promptText: string) => {
    if (currentSession.files.length === 0) {
      setIsImportModalOpen(true);
      return;
    }

    const userMsg = {
      id: `msg_user_${Date.now()}`,
      role: "user" as const,
      content: promptText,
      timestamp: Date.now(),
    };

    const sessionWithUserMsg: WorkspaceSession = {
      ...currentSession,
      updatedAt: Date.now(),
      messages: [...currentSession.messages, userMsg],
    };
    persistSession(sessionWithUserMsg);

    const totalTokens = currentSession.files.reduce(
      (acc, f) => acc + f.estimatedTokens,
      0
    );
    const eta = estimateProcessingSeconds(totalTokens, currentSession.files.length);
    setEstimatedSecondsLeft(eta);
    setIsProcessing(true);

    try {
      const response = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: promptText,
          selectedFilePath: selectedFile?.path,
          files: currentSession.files.map((f) => ({
            path: f.path,
            content: f.currentContent,
          })),
          chatHistory: currentSession.messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          apiKey: customApiKey || undefined,
        }),
      });

      const data = (await response.json()) as ProcessApiResponse & { error?: string };

      if (!response.ok || data.error) {
        throw new Error(data.error || "Не удалось обработать запрос");
      }

      // Применяем файловые операции (modify, create, split) к виртуальному дереву файлов
      let nextFiles = [...sessionWithUserMsg.files];
      const modifiedFiles: string[] = [];
      const createdFiles: string[] = [];
      const splitFiles: { source: string; parts: string[] }[] = [];
      let fileIdToFocus = selectedFile?.id || null;

      for (const op of data.fileOperations || []) {
        if (op.action === "modify" && (op.sourcePath || op.targetPath) && op.content) {
          const targetPath = op.sourcePath || op.targetPath!;
          let matched = false;
          nextFiles = nextFiles.map((f) => {
            if (f.path === targetPath) {
              matched = true;
              const metrics = calculateTextMetrics(op.content!);
              modifiedFiles.push(f.path);
              return {
                ...f,
                currentContent: op.content!,
                status: "modified" as const,
                wordCount: metrics.wordCount,
                charCount: metrics.charCount,
                estimatedTokens: metrics.estimatedTokens,
                updatedAt: Date.now(),
              };
            }
            return f;
          });

          if (!matched && op.targetPath) {
            const created = createVirtualFile(op.targetPath, op.content, "new", {
              originalContent: "",
            });
            nextFiles.push(created);
            createdFiles.push(created.path);
            fileIdToFocus = created.id;
          }
        } else if (op.action === "create" && op.targetPath && op.content) {
          const existingIdx = nextFiles.findIndex((f) => f.path === op.targetPath);
          if (existingIdx !== -1) {
            const existing = nextFiles[existingIdx];
            const metrics = calculateTextMetrics(op.content);
            nextFiles[existingIdx] = {
              ...existing,
              currentContent: op.content,
              status: "modified",
              wordCount: metrics.wordCount,
              charCount: metrics.charCount,
              estimatedTokens: metrics.estimatedTokens,
              updatedAt: Date.now(),
            };
            modifiedFiles.push(existing.path);
            fileIdToFocus = existing.id;
          } else {
            const created = createVirtualFile(op.targetPath, op.content, "new", {
              originalContent: "",
            });
            nextFiles.push(created);
            createdFiles.push(created.path);
            fileIdToFocus = created.id;
          }
        } else if (
          op.action === "split" &&
          op.sourcePath &&
          Array.isArray(op.parts) &&
          op.parts.length > 0
        ) {
          const sourceFile = nextFiles.find((f) => f.path === op.sourcePath);
          const partPaths: string[] = [];

          nextFiles = nextFiles.map((f) =>
            f.path === op.sourcePath
              ? {
                  ...f,
                  status: "split_source" as const,
                  splitCount: op.parts!.length,
                  updatedAt: Date.now(),
                }
              : f
          );

          op.parts.forEach((part, idx) => {
            const newPartFile = createVirtualFile(
              part.targetPath,
              part.content,
              "split_part",
              {
                originalContent: "",
                parentFileId: sourceFile?.id,
              }
            );
            nextFiles.push(newPartFile);
            partPaths.push(newPartFile.path);
            if (idx === 0) {
              fileIdToFocus = newPartFile.id;
            }
          });

          splitFiles.push({
            source: op.sourcePath,
            parts: partPaths,
          });
        }
      }

      const nextMetadata = {
        outline:
          data.metadata?.outline && data.metadata.outline.length > 0
            ? data.metadata.outline
            : sessionWithUserMsg.metadata.outline,
        theses:
          data.metadata?.theses && data.metadata.theses.length > 0
            ? data.metadata.theses
            : sessionWithUserMsg.metadata.theses,
        entities:
          data.metadata?.entities && data.metadata.entities.length > 0
            ? data.metadata.entities
            : sessionWithUserMsg.metadata.entities,
        keywords:
          data.metadata?.keywords && data.metadata.keywords.length > 0
            ? data.metadata.keywords
            : sessionWithUserMsg.metadata.keywords,
      };

      const operationsSummary: OperationsSummary = {
        modifiedFiles,
        createdFiles,
        splitFiles,
        planUpdated: Boolean(data.metadata?.outline && data.metadata.outline.length > 0),
        modelUsed: data.modelUsed || "gemini-3.1-flash-lite-preview",
        chunksProcessed: data.chunksProcessed || 1,
      };

      const assistantMsg = {
        id: `msg_ai_${Date.now()}`,
        role: "assistant" as const,
        content: data.reply,
        timestamp: Date.now(),
        operationsSummary,
      };

      const finalSession: WorkspaceSession = {
        ...sessionWithUserMsg,
        updatedAt: Date.now(),
        files: nextFiles,
        messages: [...sessionWithUserMsg.messages, assistantMsg],
        metadata: nextMetadata,
      };

      persistSession(finalSession);
      if (fileIdToFocus) {
        setSelectedFileId(fileIdToFocus);
      }
    } catch (error) {
      const errMsg = {
        id: `msg_err_${Date.now()}`,
        role: "assistant" as const,
        content: `Произошла ошибка при обработке: ${
          error instanceof Error ? error.message : "Неизвестная ошибка"
        }`,
        timestamp: Date.now(),
      };
      persistSession({
        ...sessionWithUserMsg,
        messages: [...sessionWithUserMsg.messages, errMsg],
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Сохранение пользовательского шаблона промпта в LocalStorage
  const handleSaveTemplate = (title: string, prompt: string) => {
    const newTpl: PromptTemplate = {
      id: `tpl_custom_${Date.now()}`,
      title,
      category: "custom",
      description: prompt,
      prompt,
    };
    const next = [...templates, newTpl];
    setTemplates(next);
    savePromptTemplates(next);
  };

  const handleDeleteTemplate = (templateId: string) => {
    const next = templates.filter((t) => t.id !== templateId);
    setTemplates(next);
    savePromptTemplates(next);
  };

  // Экспорт и скачивание готового ZIP-архива
  const handleExportZip = async () => {
    if (currentSession.files.length === 0) return;
    const blob = await buildExportZipBlob(currentSession.files, false);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scriptorium-export-${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveApiKey = () => {
    setStoredApiKey(customApiKey);
    setApiKeySavedToast(true);
    setTimeout(() => {
      setApiKeySavedToast(false);
      setIsApiKeyModalOpen(false);
    }, 900);
  };

  const handleSelectFileByPath = (path: string) => {
    const target = currentSession.files.find((f) => f.path === path);
    if (target) {
      setSelectedFileId(target.id);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#FAF7F2] text-[#1C1B18] overflow-hidden">
      {/* Верхняя навигационная панель (Header) */}
      <header className="h-15 px-5 bg-[#F3EFE6] border-b border-[#E5DEC9] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shadow-xs">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-serif font-bold tracking-tight text-[#1C1B18]">
                Scriptorium AI
              </h1>
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-[#E6F6F4] text-[#0F766E] border border-[#99F6E4]"
                data-testid="gemini-model-badge"
              >
                <Sparkles className="w-3 h-3 text-[#0D9488]" />
                gemini-3.1-flash-lite
              </span>
            </div>
            <p className="text-[11px] text-[#57534E] hidden sm:block">
              Редакторская студия: корректура, план по содержанию и умное разделение текста на файлы
            </p>
          </div>
        </div>

        {/* Правая часть шапки: Новая задача, Импорт, История сессий, API-ключ, Экспорт ZIP */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleStartNewTask}
            data-testid="new-task-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-[#EAE4D7] border border-[#D4CBB8] text-xs font-medium text-[#1C1B18] transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#0D9488]" />
            <span>Новая задача</span>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            data-testid="header-open-import-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-[#EAE4D7] border border-[#D4CBB8] text-xs font-medium text-[#1C1B18] transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#0D9488]" />
            <span>Импорт файлов / архива</span>
          </button>

          <button
            type="button"
            onClick={() => setIsHistoryOpen((v) => !v)}
            data-testid="header-history-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-[#EAE4D7] border border-[#D4CBB8] text-xs font-medium text-[#1C1B18] transition-colors"
          >
            <History className="w-3.5 h-3.5 text-[#57534E]" />
            <span className="hidden md:inline">История ({sessions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setIsApiKeyModalOpen(true)}
            data-testid="header-apikey-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-[#EAE4D7] border border-[#D4CBB8] text-xs font-medium text-[#1C1B18] transition-colors"
            title="Настроить ключ Gemini API"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#0D9488]" />
            <span className="hidden lg:inline">
              {customApiKey ? "API-ключ активен" : "API-ключ"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportZip}
            disabled={currentSession.files.length === 0}
            data-testid="export-zip-btn"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-40 text-white text-xs font-semibold transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Скачать ZIP ({currentSession.files.length})</span>
          </button>
        </div>
      </header>

      {/* Выпадающая панель истории сессий (IndexedDB) */}
      {isHistoryOpen && (
        <div
          className="px-6 py-3 bg-[#EAE4D7] border-b border-[#D4CBB8] flex items-center justify-between gap-4 overflow-x-auto"
          data-testid="sessions-history-bar"
        >
          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            <span className="text-xs font-semibold text-[#57534E] shrink-0">
              Сохранённые сессии (IndexedDB):
            </span>
            {sessions.map((sess) => {
              const isCurrent = sess.id === currentSession.id;
              return (
                <div
                  key={sess.id}
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs border transition-colors shrink-0 ${
                    isCurrent
                      ? "bg-[#E6F6F4] border-[#0D9488] text-[#0F766E] font-semibold"
                      : "bg-[#FFFFFF] border-[#D4CBB8] text-[#1C1B18]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentSession(sess);
                      setSelectedFileId(sess.files[0]?.id || null);
                    }}
                  >
                    {sess.title} ({sess.files.length} ф.)
                  </button>
                  {sessions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        deleteSessionFromDB(sess.id);
                        const nextList = sessions.filter((s) => s.id !== sess.id);
                        setSessions(nextList);
                        if (isCurrent && nextList[0]) {
                          setCurrentSession(nextList[0]);
                          setSelectedFileId(nextList[0].files[0]?.id || null);
                        }
                      }}
                      className="text-[#8C857B] hover:text-[#991B1B]"
                      title="Удалить сессию"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setIsHistoryOpen(false)}
            className="text-xs text-[#57534E] hover:text-[#1C1B18] shrink-0"
          >
            Скрыть
          </button>
        </div>
      )}

      {/* Двухпанельный Split-View интерфейс */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Левая панель (40% / 460px): Дерево файлов + Чат с ИИ и шаблоны */}
        <aside
          className="w-full lg:w-[460px] xl:w-[500px] border-r border-[#E5DEC9] flex flex-col min-h-0 shrink-0 bg-[#F3EFE6]"
          data-testid="split-left-panel"
        >
          <FileTree
            files={currentSession.files}
            selectedFileId={selectedFile?.id || null}
            onSelectFile={(id) => setSelectedFileId(id)}
            onDeleteFile={handleDeleteFile}
            onRevertFile={handleRevertFile}
            onOpenImportModal={() => setIsImportModalOpen(true)}
          />

          <ChatPanel
            messages={currentSession.messages}
            templates={templates}
            isProcessing={isProcessing}
            estimatedSecondsLeft={estimatedSecondsLeft}
            selectedFilePath={selectedFile?.path}
            onSendMessage={handleSendMessage}
            onSaveTemplate={handleSaveTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
        </aside>

        {/* Правая панель (60%): Вкладки с результатами, Side-by-Side Diff, Чистое превью, Редактор и План */}
        <section
          className="flex-1 min-w-0 min-h-0 flex flex-col"
          data-testid="split-right-panel"
        >
          <DocumentViewer
            file={selectedFile}
            allFiles={currentSession.files}
            metadata={currentSession.metadata}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            onUpdateFileContent={handleUpdateFileContent}
            onSelectFileByPath={handleSelectFileByPath}
            isProcessing={isProcessing}
            estimatedSecondsLeft={estimatedSecondsLeft}
          />
        </section>
      </div>

      {/* Всплывающее модальное окно импорта файлов при старте новой задачи */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportFiles={handleImportFiles}
        existingFileCount={currentSession.files.length}
      />

      {/* Модальное окно настройки API-ключа Gemini 3.1 Flash Lite */}
      {isApiKeyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1B18]/45 backdrop-blur-[2px] p-4"
          data-testid="apikey-modal"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#E5DEC9] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#F3EFE6] border-b border-[#E5DEC9] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-4 h-4 text-[#0D9488]" />
                <h3 className="text-base font-serif font-bold text-[#1C1B18]">
                  Настройка ключа Gemini 3.1 Flash Lite
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsApiKeyModalOpen(false)}
                className="p-1 rounded-lg text-[#57534E] hover:text-[#1C1B18]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-[#57534E] leading-relaxed">
                Укажите ваш API-ключ из <strong>Google AI Studio</strong> для прямых запросов к модели{" "}
                <code className="font-mono bg-[#EAE4D7] px-1.5 py-0.5 rounded text-[#0F766E]">
                  gemini-3.1-flash-lite-preview
                </code>
                . Ключ сохраняется локально в вашем браузере (или в переменной окружения{" "}
                <code className="font-mono">GEMINI_API_KEY</code> на сервере).
              </p>

              <input
                type="password"
                value={customApiKey}
                onChange={(e) => setCustomApiKey(e.target.value)}
                data-testid="apikey-input"
                placeholder="AIzaSy..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4CBB8] text-sm font-mono text-[#1C1B18] focus:outline-none focus:border-[#0D9488]"
              />

              {apiKeySavedToast && (
                <div className="flex items-center gap-1.5 text-xs text-[#065F46] bg-[#D1FAE5] px-3 py-2 rounded-xl">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Ключ успешно сохранён!</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsApiKeyModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D4CBB8] bg-[#FFFFFF] text-xs font-medium text-[#57534E]"
                >
                  Закрыть
                </button>
                <button
                  type="button"
                  onClick={handleSaveApiKey}
                  data-testid="save-apikey-btn"
                  className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
                >
                  Сохранить ключ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
