"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Sparkles,
  BookmarkPlus,
  CheckCircle2,
  Split,
  FilePlus2,
  FileEdit,
  Trash2,
} from "lucide-react";
import { ChatMessage, PromptTemplate } from "@/types/workspace";

interface ChatPanelProps {
  messages: ChatMessage[];
  templates: PromptTemplate[];
  isProcessing: boolean;
  estimatedSecondsLeft: number;
  selectedFilePath?: string;
  onSendMessage: (promptText: string) => void;
  onSaveTemplate: (title: string, prompt: string) => void;
  onDeleteTemplate: (templateId: string) => void;
}

export default function ChatPanel({
  messages,
  templates,
  isProcessing,
  estimatedSecondsLeft,
  selectedFilePath,
  onSendMessage,
  onSaveTemplate,
  onDeleteTemplate,
}: ChatPanelProps) {
  const [inputPrompt, setInputPrompt] = useState("");
  const [showNewTemplateForm, setShowNewTemplateForm] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isProcessing]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = inputPrompt.trim();
    if (!text || isProcessing) return;
    setInputPrompt("");
    onSendMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCreateTemplate = () => {
    if (!newTemplateTitle.trim() || !inputPrompt.trim()) return;
    onSaveTemplate(newTemplateTitle.trim(), inputPrompt.trim());
    setNewTemplateTitle("");
    setShowNewTemplateForm(false);
  };

  return (
    <div
      className="flex-1 flex flex-col min-h-0 bg-[#F3EFE6]"
      data-testid="chat-panel"
    >
      {/* Панель быстрых шаблонов промптов */}
      <div className="px-4 py-2.5 border-b border-[#E5DEC9] bg-[#FAF7F2]/70 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
            Быстрые задачи Gemini 3.1 Flash Lite
          </span>
          <button
            type="button"
            onClick={() => setShowNewTemplateForm((v) => !v)}
            data-testid="toggle-save-template-btn"
            className="inline-flex items-center gap-1 text-[11px] text-[#0D9488] hover:underline font-medium"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Сохранить промпт как шаблон
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5" data-testid="prompt-templates-bar">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="group inline-flex items-center rounded-xl bg-[#FFFFFF] border border-[#D4CBB8] hover:border-[#0D9488] transition-colors overflow-hidden"
            >
              <button
                type="button"
                disabled={isProcessing}
                data-testid={`prompt-template-${tpl.id}`}
                onClick={() => onSendMessage(tpl.prompt)}
                title={tpl.description}
                className="px-2.5 py-1 text-xs font-medium text-[#1C1B18] hover:text-[#0D9488] disabled:opacity-50 transition-colors"
              >
                {tpl.title}
              </button>
              {tpl.category === "custom" && (
                <button
                  type="button"
                  onClick={() => onDeleteTemplate(tpl.id)}
                  className="pr-2 pl-1 text-[#8C857B] hover:text-[#991B1B]"
                  title="Удалить шаблон"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {showNewTemplateForm && (
          <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#E5DEC9] flex items-center gap-2">
            <input
              type="text"
              value={newTemplateTitle}
              onChange={(e) => setNewTemplateTitle(e.target.value)}
              data-testid="new-template-title-input"
              placeholder="Название шаблона (напр. «Академический стиль»)"
              className="flex-1 px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#E5DEC9] text-xs text-[#1C1B18] focus:outline-none focus:border-[#0D9488]"
            />
            <button
              type="button"
              onClick={handleCreateTemplate}
              data-testid="confirm-save-template-btn"
              disabled={!newTemplateTitle.trim() || !inputPrompt.trim()}
              className="px-3 py-1 rounded-lg bg-[#0D9488] text-white text-xs font-medium disabled:opacity-40"
            >
              Сохранить
            </button>
          </div>
        )}
      </div>

      {/* Лента сообщений диалога с ИИ */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-3"
        data-testid="chat-messages-list"
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              data-testid={`chat-message-${msg.role}`}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-xs ${
                  isUser
                    ? "bg-[#0D9488] text-white rounded-br-sm"
                    : "bg-[#FFFFFF] text-[#1C1B18] border border-[#E5DEC9] rounded-bl-sm"
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {/* Сводка выполненных операций над файлами */}
                {msg.operationsSummary && (
                  <div
                    className="mt-2.5 pt-2.5 border-t border-[#E5DEC9] space-y-1.5 text-[11px]"
                    data-testid="message-operations-summary"
                  >
                    {msg.operationsSummary.modifiedFiles.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[#92400E]">
                        <FileEdit className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Исправлено файлов:{" "}
                          <strong className="font-mono">
                            {msg.operationsSummary.modifiedFiles.join(", ")}
                          </strong>
                        </span>
                      </div>
                    )}

                    {msg.operationsSummary.createdFiles.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[#065F46]">
                        <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Создано файлов:{" "}
                          <strong className="font-mono">
                            {msg.operationsSummary.createdFiles.join(", ")}
                          </strong>
                        </span>
                      </div>
                    )}

                    {msg.operationsSummary.splitFiles.map((sp, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-[#075985]">
                        <Split className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          Разделён <strong className="font-mono">{sp.source}</strong> на{" "}
                          <strong>{sp.parts.length}</strong> частей:{" "}
                          <span className="font-mono">{sp.parts.join(", ")}</span>
                        </span>
                      </div>
                    ))}

                    <div className="flex items-center justify-between text-[10px] text-[#8C857B] pt-1">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-[#0D9488]" />
                        Модель: {msg.operationsSummary.modelUsed || "gemini-3.1-flash-lite-preview"}
                      </span>
                      {msg.operationsSummary.chunksProcessed && (
                        <span>Чанков: {msg.operationsSummary.chunksProcessed}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isProcessing && (
          <div
            className="flex items-start"
            data-testid="chat-processing-indicator"
          >
            <div className="rounded-2xl rounded-bl-sm bg-[#FFFFFF] border border-[#99F6E4] px-4 py-3 text-xs text-[#0F766E] space-y-2 w-full max-w-[90%]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse text-[#0D9488]" />
                  Gemini 3.1 Flash Lite анализирует и редактирует текст...
                </span>
                <span className="font-mono text-[11px] bg-[#E6F6F4] px-2 py-0.5 rounded-md">
                  Осталось ~{estimatedSecondsLeft} сек
                </span>
              </div>
              <div className="space-y-1.5 pt-1">
                <div className="h-2 w-4/5 rounded-full bg-[#E6F6F4] animate-pulse" />
                <div className="h-2 w-3/5 rounded-full bg-[#E6F6F4] animate-pulse" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Поле ввода инструкции чата */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-[#E5DEC9] bg-[#FAF7F2]"
      >
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#D4CBB8] focus-within:border-[#0D9488] p-2.5 shadow-xs transition-colors">
          <textarea
            rows={2}
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isProcessing}
            data-testid="chat-input-textarea"
            placeholder={
              selectedFilePath
                ? `Напишите задачу для ИИ (активен ${selectedFilePath}): «Исправь ошибки», «Составь план», «Раздели на файлы»...`
                : "Напишите задачу для Gemini 3.1 Flash Lite..."
            }
            className="w-full resize-none bg-transparent text-xs text-[#1C1B18] placeholder:text-[#8C857B] focus:outline-none"
          />
          <div className="flex items-center justify-between pt-1.5 border-t border-[#F3EFE6]">
            <span className="text-[11px] text-[#8C857B] truncate max-w-[230px]">
              {selectedFilePath ? `Контекст: ${selectedFilePath} + проект` : "Контекст: весь проект"}
            </span>
            <button
              type="submit"
              disabled={!inputPrompt.trim() || isProcessing}
              data-testid="chat-send-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-40 text-white text-xs font-semibold transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Выполнить
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
