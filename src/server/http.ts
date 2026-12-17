import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";
import { AppError } from "./errors";
import { getSessionFromCookie } from "./auth/session";
import { checkRateLimit } from "./auth/rate-limit";
import type { SessionUser } from "./auth/guards";

export interface RouteRateLimit {
  name: string;
  limit: number;
  windowSec: number;
  by: "ip" | "user" | "ip+email";
}

export interface RouteConfig<
  TBody extends ZodTypeAny | undefined = undefined,
  TQuery extends ZodTypeAny | undefined = undefined,
> {
  auth?: true | "admin";
  body?: TBody;
  query?: TQuery;
  rateLimit?: RouteRateLimit;
}

export interface RouteContext<
  TBody = unknown,
  TQuery = unknown,
  TParams extends Record<string, string> = Record<string, string>,
> {
  req: NextRequest;
  user: SessionUser | null;
  sessionToken: string | null;
  body: TBody;
  query: TQuery;
  params: TParams;
}

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return;
  }
  const origin = req.headers.get("origin");
  if (!origin) return;

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new AppError("FORBIDDEN", "Invalid request origin.");
  }

  const allowedHosts = new Set<string>();
  const appUrl = process.env.APP_URL;
  if (appUrl) {
    try {
      allowedHosts.add(new URL(appUrl).host);
    } catch {
      // ignore invalid APP_URL
    }
  }
  for (const envHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    const clean = envHost?.trim();
    if (clean) allowedHosts.add(clean);
  }

  const reqHost = req.headers.get("host")?.trim();
  const fwdHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();

  if (allowedHosts.size === 0 || process.env.VERCEL) {
    if (reqHost) allowedHosts.add(reqHost);
    if (fwdHost) allowedHosts.add(fwdHost);
  }

  if (allowedHosts.size > 0 && !allowedHosts.has(originHost)) {
    throw new AppError("FORBIDDEN", "Cross-origin request blocked.");
  }
}

function zodToFieldErrors(err: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export function route<
  TBody extends ZodTypeAny | undefined = undefined,
  TQuery extends ZodTypeAny | undefined = undefined,
  TParams extends Record<string, string> = Record<string, string>,
>(
  config: RouteConfig<TBody, TQuery>,
  handler: (
    ctx: RouteContext<
      TBody extends ZodTypeAny ? z.infer<TBody> : undefined,
      TQuery extends ZodTypeAny ? z.infer<TQuery> : undefined,
      TParams
    >
  ) => Promise<NextResponse | Response>
) {
  return async (
    req: NextRequest,
    nextCtx: { params: Promise<TParams> }
  ): Promise<Response> => {
    try {
      assertSameOrigin(req);

      let user: SessionUser | null = null;
      let sessionToken: string | null = null;
      if (config.auth) {
        const sessionData = await getSessionFromCookie();
        if (!sessionData) {
          throw new AppError(
            "UNAUTHENTICATED",
            "Please log in to continue."
          );
        }
        user = sessionData.user;
        sessionToken = sessionData.token;
        if (config.auth === "admin" && user.role !== "ADMIN") {
          throw new AppError(
            "FORBIDDEN",
            "You do not have permission to perform this action."
          );
        }
      }

      let parsedBody: unknown = undefined;
      if (config.body) {
        let raw: unknown;
        try {
          raw = await req.json();
        } catch {
          throw new AppError("VALIDATION", "Invalid JSON request body.");
        }
        const res = config.body.safeParse(raw);
        if (!res.success) {
          throw new AppError("VALIDATION", "Please check the highlighted fields.", {
            fieldErrors: zodToFieldErrors(res.error),
          });
        }
        parsedBody = res.data;
      }

      let parsedQuery: unknown = undefined;
      if (config.query) {
        const rawQuery = Object.fromEntries(req.nextUrl.searchParams.entries());
        const res = config.query.safeParse(rawQuery);
        if (!res.success) {
          throw new AppError("VALIDATION", "Invalid query parameters.", {
            fieldErrors: zodToFieldErrors(res.error),
          });
        }
        parsedQuery = res.data;
      }

      if (config.rateLimit) {
        const ip = getClientIp(req);
        let keyPart = ip;
        if (config.rateLimit.by === "user") {
          keyPart = user?.id ?? ip;
        } else if (config.rateLimit.by === "ip+email") {
          const email =
            typeof (parsedBody as { email?: unknown })?.email === "string"
              ? (parsedBody as { email: string }).email.trim().toLowerCase()
              : "";
          keyPart = `${ip}:${email}`;
        }
        await checkRateLimit({
          key: `${config.rateLimit.name}:${keyPart}`,
          limit: config.rateLimit.limit,
          windowSec: config.rateLimit.windowSec,
        });
      }

      const params = nextCtx?.params ? await nextCtx.params : ({} as TParams);

      return await handler({
        req,
        user,
        sessionToken,
        body: parsedBody as TBody extends ZodTypeAny ? z.infer<TBody> : undefined,
        query: parsedQuery as TQuery extends ZodTypeAny ? z.infer<TQuery> : undefined,
        params,
      });
    } catch (err) {
      if (err instanceof AppError) {
        const headers: Record<string, string> = {};
        if (err.retryAfter) {
          headers["Retry-After"] = String(err.retryAfter);
        }
        return NextResponse.json(
          {
            error: {
              code: err.code,
              message: err.message,
              ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
              ...(err.retryAfter ? { retryAfter: err.retryAfter } : {}),
            },
          },
          { status: err.status, headers }
        );
      }

      console.error("[API Unhandled Error]", err);
      return NextResponse.json(
        {
          error: {
            code: "INTERNAL_ERROR",
            message: "Something went wrong on our end. Please try again.",
          },
        },
        { status: 500 }
      );
    }
  };
}
