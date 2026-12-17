import "server-only";

export interface AIMessageInput {
  role: "user" | "assistant";
  content: string;
}

export interface AICompleteRequest {
  system: string;
  messages: AIMessageInput[];
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
  schemaHint?: "intake" | "slides" | "quiz" | "flashcards" | "practice";
}

export interface AICompleteResponse {
  text: string;
  provider: string;
  model: string;
}

export interface AIProvider {
  readonly id: string;
  readonly model: string;
  isConfigured(): boolean;
  complete(req: AICompleteRequest): Promise<AICompleteResponse>;
}

export class AIProviderError extends Error {
  readonly provider: string;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(
    provider: string,
    message: string,
    opts?: { status?: number; retryable?: boolean }
  ) {
    super(message);
    this.name = "AIProviderError";
    this.provider = provider;
    this.status = opts?.status;
    this.retryable = opts?.retryable ?? false;
  }
}
