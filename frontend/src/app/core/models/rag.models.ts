export interface ChatRequest {
  message: string;
  tenantId: string;
  similarityThreshold: number;
  topK: number;
}

export interface Citation {
  documentId: string;
  filename: string;
  pageNumber: number;
  snippet: string;
}

export interface DocumentUploadResponse {
  documentId: string;
  filename: string;
  tenantId: string;
  s3Key: string;
  status: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  citations?: Citation[];
  isStreaming?: boolean;
  isError?: boolean;
}

export interface UploadedDocItem {
  documentId: string;
  filename: string;
  tenantId: string;
  status: 'UPLOADING' | 'QUEUED' | 'ERROR';
  uploadedAt: Date;
  errorMessage?: string;
}
