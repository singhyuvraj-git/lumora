import "server-only";

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "RATE_LIMITED"
  | "EMAIL_EXISTS"
  | "ACCOUNT_NOT_FOUND"
  | "INVALID_PASSWORD"
  | "NOT_ENROLLED"
  | "AI_NOT_CONFIGURED"
  | "AI_PROVIDER_ERROR"
  | "AI_INVALID_OUTPUT"
  | "AI_DAILY_LIMIT"
  | "YOUTUBE_NOT_CONFIGURED"
  | "YOUTUBE_ERROR"
  | "YOUTUBE_QUOTA"
  | "PDF_FAILED"
  | "EMAIL_NOT_CONFIGURED"
  | "LEISURE_LIMIT_REACHED"
  | "FOCUS_ACTIVE";

const STATUS_MAP: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 422,
  RATE_LIMITED: 429,
  EMAIL_EXISTS: 409,
  ACCOUNT_NOT_FOUND: 404,
  INVALID_PASSWORD: 401,
  NOT_ENROLLED: 403,
  AI_NOT_CONFIGURED: 503,
  AI_PROVIDER_ERROR: 502,
  AI_INVALID_OUTPUT: 502,
  AI_DAILY_LIMIT: 429,
  YOUTUBE_NOT_CONFIGURED: 503,
  YOUTUBE_ERROR: 502,
  YOUTUBE_QUOTA: 429,
  PDF_FAILED: 500,
  EMAIL_NOT_CONFIGURED: 503,
  LEISURE_LIMIT_REACHED: 403,
  FOCUS_ACTIVE: 409,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;
  readonly retryAfter?: number;

  constructor(
    code: ErrorCode,
    message: string,
    opts?: {
      status?: number;
      fieldErrors?: Record<string, string>;
      retryAfter?: number;
    }
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = opts?.status ?? STATUS_MAP[code];
    this.fieldErrors = opts?.fieldErrors;
    this.retryAfter = opts?.retryAfter;
  }
}
