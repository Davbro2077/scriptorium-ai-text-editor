export type FileStatus = 'original' | 'modified' | 'new' | 'split_source' | 'split_part';

export interface VirtualFile {
  id: string;
  path: string;
  name: string;
  originalContent: string;
  currentContent: string;
  status: FileStatus;
  splitCount?: number;
  parentFileId?: string;
  wordCount: number;
  charCount: number;
  estimatedTokens: number;
  updatedAt: number;
}

export interface PlanOutlineItem {
  id: string;
  title: string;
  level: number;
  summary: string;
  targetFilePath?: string;
}

export interface ExtractedMetadata {
  outline: PlanOutlineItem[];
  theses: string[];
  entities: string[];
  keywords: string[];
}

export interface OperationsSummary {
  modifiedFiles: string[];
  createdFiles: string[];
  splitFiles: { source: string; parts: string[] }[];
  planUpdated: boolean;
  modelUsed?: string;
  chunksProcessed?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  operationsSummary?: OperationsSummary;
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: 'tech_docs' | 'literature' | 'lectures' | 'custom';
  prompt: string;
  description: string;
}

export interface WorkspaceSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  files: VirtualFile[];
  messages: ChatMessage[];
  metadata: ExtractedMetadata;
}

export interface FileOperationPayload {
  action: 'modify' | 'create' | 'split';
  sourcePath?: string;
  targetPath?: string;
  content?: string;
  parts?: {
    targetPath: string;
    content: string;
  }[];
}

export interface ProcessApiResponse {
  reply: string;
  fileOperations: FileOperationPayload[];
  metadata?: Partial<ExtractedMetadata>;
  modelUsed: string;
  chunksProcessed: number;
}
