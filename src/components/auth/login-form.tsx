"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Info } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, FieldError } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

interface LoginFormProps {
  nextUrl: string;
  initialEmail?: string;
  showProtectedNotice?: boolean;
}

export function LoginForm({
  nextUrl,
  initialEmail = "",
  showProtectedNotice = false,
}: LoginFormProps) {
  const [hydrated, setHydrated] = useState(false);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);
  const [error, setError] = useState<{
    code?: string;
    message: string;
    fieldErrors?: Record<string, string>;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        json: { email, password },
      });
      window.location.assign(nextUrl);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError({
          code: err.code,
          message: err.message,
          fieldErrors: err.fieldErrors,
        });
      } else {
        setError({ message: "Unable to log in right now. Please try again." });
      }
      setLoading(false);
    }
  }

  const registerHref = `/register?next=${encodeURIComponent(nextUrl)}${
    email.trim() ? `&email=${encodeURIComponent(email.trim())}` : ""
  }`;

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <h1 className="font-serif text-2xl font-semibold leading-snug tracking-tight text-ink">
          Welcome back
        </h1>
        <CardDescription>
          Log in to continue your lessons, notes, and study goals.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {showProtectedNotice && !error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-teal/25 bg-teal-soft px-3.5 py-2.5 text-xs text-ink-soft">
            <Info className="h-4 w-4 text-teal shrink-0 mt-0.5" />
            <span>
              Log in or create a free account to access your courses, lessons,
              and saved study materials. You&apos;ll be taken right back after logging in.
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-sm text-ink space-y-2"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
              <p className="font-medium">{error.message}</p>
            </div>
            {error.code === "ACCOUNT_NOT_FOUND" && (
              <div className="pl-6">
                <Link
                  href={registerHref}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
                >
                  Create a free account with this email
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
            {error.code === "INVALID_PASSWORD" && (
              <div className="pl-6">
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-teal hover:underline"
                >
                  Reset your password
                </Link>
              </div>
            )}
          </div>
        )}

        <form
          method="post"
          data-hydrated={hydrated ? "true" : "false"}
          onSubmit={handleSubmit}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="student@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={Boolean(error?.fieldErrors?.email)}
            />
            <FieldError message={error?.fieldErrors?.email} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-teal hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={Boolean(error?.fieldErrors?.password)}
            />
            <FieldError message={error?.fieldErrors?.password} />
          </div>

          <Button type="submit" className="w-full" loading={loading}>
            Log in
          </Button>
        </form>

        <p className="text-center text-sm text-muted pt-2">
          New to Lumora?{" "}
          <Link
            href={registerHref}
            className="font-semibold text-teal hover:underline"
          >
            Create a free account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
