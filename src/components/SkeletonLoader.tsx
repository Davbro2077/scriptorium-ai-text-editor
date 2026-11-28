"use client";

import React from "react";
import { Sparkles, Clock } from "lucide-react";

interface SkeletonLoaderProps {
  estimatedSecondsLeft: number;
  activeTaskLabel?: string;
}

export default function SkeletonLoader({
  estimatedSecondsLeft,
  activeTaskLabel = "Обработка документов моделью Gemini 3.1 Flash Lite",
}: SkeletonLoaderProps) {
  return (
    <div
      className="h-full w-full p-8 md:p-12 bg-[#FFFFFF] flex flex-col justify-between overflow-hidden"
      data-testid="editorial-skeleton-loader"
    >
      <div className="max-w-3xl mx-auto w-full space-y-8">
        {/* Верхняя плашка статуса и оценки оставшегося времени (ETA) */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DEC9]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E6F6F4] border border-[#99F6E4] flex items-center justify-center text-[#0D9488]">
              <Sparkles className="w-4 h-4 animate-spin" />
            </div>
            <div>
              <p className="text-sm font-serif font-semibold text-[#1C1B18]">
                {activeTaskLabel}
              </p>
              <p className="text-xs text-[#57534E]">
                Семантический чанкинг, выверка стиля и построение структуры...
              </p>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E6F6F4] text-[#0F766E] border border-[#99F6E4] text-xs font-mono font-medium"
            data-testid="skeleton-eta-badge"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Осталось ~{estimatedSecondsLeft} сек</span>
          </div>
        </div>

        {/* Журнальный скелетон документа */}
        <div className="space-y-6 animate-pulse pt-2">
          <div className="h-8 w-2/3 rounded-xl bg-[#EAE4D7]" />
          <div className="space-y-3">
            <div className="h-4 w-full rounded-lg bg-[#F3EFE6]" />
            <div className="h-4 w-11/12 rounded-lg bg-[#F3EFE6]" />
            <div className="h-4 w-4/5 rounded-lg bg-[#F3EFE6]" />
          </div>

          <div className="h-6 w-1/2 rounded-xl bg-[#EAE4D7] pt-4" />
          <div className="space-y-3">
            <div className="h-4 w-full rounded-lg bg-[#F3EFE6]" />
            <div className="h-4 w-10/12 rounded-lg bg-[#F3EFE6]" />
            <div className="h-4 w-full rounded-lg bg-[#F3EFE6]" />
            <div className="h-4 w-3/4 rounded-lg bg-[#F3EFE6]" />
          </div>

          <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E5DEC9] space-y-2.5">
            <div className="h-3.5 w-1/3 rounded bg-[#EAE4D7]" />
            <div className="h-3 w-5/6 rounded bg-[#F3EFE6]" />
            <div className="h-3 w-2/3 rounded bg-[#F3EFE6]" />
          </div>
        </div>
      </div>
    </div>
  );
}
