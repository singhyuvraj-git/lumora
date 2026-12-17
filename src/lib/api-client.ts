export interface ApiErrorBody {
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  retryAfter?: number;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string>;
  readonly retryAfter?: number;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.status = status;
    this.code = body.code;
    this.fieldErrors = body.fieldErrors;
    this.retryAfter = body.retryAfter;
  }
}

export async function apiFetch<T>(
  url: string,
  init?: RequestInit & { json?: unknown }
): Promise<T> {
  const headers = new Headers(init?.headers);
  let body = init?.body;

  if (init?.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }

  const res = await fetch(url, {
    ...init,
    headers,
    body,
    credentials: "same-origin",
  });

  if (!res.ok) {
    let parsed: { error?: ApiErrorBody } | null = null;
    try {
      parsed = await res.json();
    } catch {
      // ignore non-json error bodies
    }
    const errBody: ApiErrorBody = parsed?.error ?? {
      code: "REQUEST_FAILED",
      message: `Request failed with status ${res.status}`,
    };
    throw new ApiClientError(res.status, errBody);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}
