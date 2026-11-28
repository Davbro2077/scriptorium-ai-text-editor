"use client";

import React, { useState, useMemo } from "react";
import {
  Folder,
  FolderOpen,
  FileText,
  ChevronRight,
  ChevronDown,
  Search,
  Trash2,
  Plus,
  RotateCcw,
} from "lucide-react";
import { VirtualFile, FileStatus } from "@/types/workspace";

interface FileTreeProps {
  files: VirtualFile[];
  selectedFileId: string | null;
  onSelectFile: (fileId: string) => void;
  onDeleteFile: (fileId: string) => void;
  onRevertFile: (fileId: string) => void;
  onOpenImportModal: () => void;
}

interface TreeFolderNode {
  name: string;
  path: string;
  folders: Record<string, TreeFolderNode>;
  files: VirtualFile[];
}

function getStatusBadge(status: FileStatus, splitCount?: number) {
  switch (status) {
    case "new":
    case "split_part":
      return {
        label: "Новый",
        className: "bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]",
      };
    case "modified":
      return {
        label: "Изменён",
        className: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
      };
    case "split_source":
      return {
        label: `Разделён на ${splitCount || 2} частей`,
        className: "bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]",
      };
    default:
      return null;
  }
}

export default function FileTree({
  files,
  selectedFileId,
  onSelectFile,
  onDeleteFile,
  onRevertFile,
  onOpenImportModal,
}: FileTreeProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedDirs, setCollapsedDirs] = useState<Record<string, boolean>>({});

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) => f.path.toLowerCase().includes(q) || f.currentContent.toLowerCase().includes(q)
    );
  }, [files, searchQuery]);

  const rootNode = useMemo(() => {
    const root: TreeFolderNode = {
      name: "root",
      path: "",
      folders: {},
      files: [],
    };

    for (const file of filteredFiles) {
      const segments = file.path.split("/").filter(Boolean);
      if (segments.length <= 1) {
        root.files.push(file);
      } else {
        let current = root;
        let currentPath = "";
        for (let i = 0; i < segments.length - 1; i++) {
          const dirName = segments[i];
          currentPath = currentPath ? `${currentPath}/${dirName}` : dirName;
          if (!current.folders[dirName]) {
            current.folders[dirName] = {
              name: dirName,
              path: currentPath,
              folders: {},
              files: [],
            };
          }
          current = current.folders[dirName];
        }
        current.files.push(file);
      }
    }

    return root;
  }, [filteredFiles]);

  const toggleDirectory = (dirPath: string) => {
    setCollapsedDirs((prev) => ({
      ...prev,
      [dirPath]: !prev[dirPath],
    }));
  };

  const renderFileItem = (file: VirtualFile, depth: number) => {
    const isSelected = file.id === selectedFileId;
    const badge = getStatusBadge(file.status, file.splitCount);

    return (
      <div
        key={file.id}
        data-testid={`file-tree-item-${file.path}`}
        onClick={() => onSelectFile(file.id)}
        style={{ paddingLeft: `${depth * 14 + 10}px` }}
        className={`group flex items-center justify-between pr-2.5 py-1.5 rounded-xl cursor-pointer text-xs transition-colors ${
          isSelected
            ? "bg-[#E6F6F4] text-[#0F766E] font-medium border border-[#99F6E4]"
            : "text-[#1C1B18] hover:bg-[#EAE4D7]/70 border border-transparent"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <FileText
            className={`w-3.5 h-3.5 shrink-0 ${
              isSelected ? "text-[#0D9488]" : "text-[#8C857B]"
            }`}
          />
          <span className="font-mono truncate" title={file.path}>
            {file.name}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {badge && (
            <span
              data-testid={`file-badge-${file.path}`}
              className={`px-1.5 py-0.5 text-[10px] font-medium rounded-md border ${badge.className}`}
            >
              {badge.label}
            </span>
          )}

          {file.status === "modified" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRevertFile(file.id);
              }}
              title="Откатить к исходному тексту"
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[#D4CBB8]/60 text-[#57534E] transition-opacity"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteFile(file.id);
            }}
            title="Удалить файл из сессии"
            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[#FEE2E2] text-[#8C857B] hover:text-[#991B1B] transition-opacity"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  };

  const renderFolderNode = (node: TreeFolderNode, depth = 0): React.ReactNode => {
    const folderEntries = Object.values(node.folders);
    return (
      <div key={node.path || "root"} className="space-y-0.5">
        {folderEntries.map((subFolder) => {
          const isCollapsed = !!collapsedDirs[subFolder.path];
          return (
            <div key={subFolder.path} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleDirectory(subFolder.path)}
                style={{ paddingLeft: `${depth * 14 + 8}px` }}
                className="w-full flex items-center gap-1.5 py-1.5 pr-2 rounded-lg text-xs font-medium text-[#57534E] hover:text-[#1C1B18] hover:bg-[#EAE4D7]/50 transition-colors"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-[#8C857B]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[#8C857B]" />
                )}
                {isCollapsed ? (
                  <Folder className="w-3.5 h-3.5 text-[#0D9488]" />
                ) : (
                  <FolderOpen className="w-3.5 h-3.5 text-[#0D9488]" />
                )}
                <span className="font-mono truncate">{subFolder.name}</span>
              </button>
              {!isCollapsed && renderFolderNode(subFolder, depth + 1)}
            </div>
          );
        })}
        {node.files.map((file) => renderFileItem(file, depth))}
      </div>
    );
  };

  const totalWords = files.reduce((sum, f) => sum + f.wordCount, 0);
  const modifiedOrNewCount = files.filter(
    (f) => f.status === "modified" || f.status === "new" || f.status === "split_part"
  ).length;

  return (
    <div
      className="flex flex-col border-b border-[#E5DEC9] bg-[#F3EFE6]"
      data-testid="file-tree-panel"
    >
      {/* Заголовок дерева файлов */}
      <div className="px-4 py-2.5 flex items-center justify-between border-b border-[#E5DEC9]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
            Дерево проекта
          </span>
          <span
            className="px-2 py-0.5 text-[11px] font-mono rounded-full bg-[#EAE4D7] text-[#1C1B18]"
            data-testid="file-tree-count"
          >
            {files.length}
          </span>
          {modifiedOrNewCount > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-[#D1FAE5] text-[#065F46]">
              +{modifiedOrNewCount} обработано
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenImportModal}
          data-testid="open-import-from-tree-btn"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFFFFF] hover:bg-[#E6F6F4] text-[#0D9488] border border-[#D4CBB8] text-xs font-medium transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Импорт
        </button>
      </div>

      {/* Поиск по файлам */}
      {files.length > 2 && (
        <div className="px-3 pt-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8C857B] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Фильтр по имени или тексту файла..."
              className="w-full pl-8 pr-3 py-1 rounded-lg bg-[#FAF7F2] border border-[#E5DEC9] text-xs text-[#1C1B18] placeholder:text-[#8C857B] focus:outline-none focus:border-[#0D9488]"
            />
          </div>
        </div>
      )}

      {/* Список файлов */}
      <div className="p-2.5 max-h-52 overflow-y-auto space-y-0.5" data-testid="file-tree-nodes">
        {files.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-xs text-[#57534E]">В текущей сессии пока нет файлов</p>
            <button
              type="button"
              onClick={onOpenImportModal}
              className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-medium"
            >
              Загрузить файлы или архив
            </button>
          </div>
        ) : (
          renderFolderNode(rootNode, 0)
        )}
      </div>

      {/* Строка статистики */}
      <div className="px-4 py-1.5 bg-[#EAE4D7]/50 border-t border-[#E5DEC9] flex items-center justify-between text-[11px] text-[#57534E] font-mono">
        <span>Всего слов: {totalWords.toLocaleString("ru-RU")}</span>
        <span>Лимит: {files.length} / 50 файлов</span>
      </div>
    </div>
  );
}
