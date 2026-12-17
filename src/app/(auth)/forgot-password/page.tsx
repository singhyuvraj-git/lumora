"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResultMessage(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>(
        "/api/auth/forgot-password",
        { method: "POST", json: { email } }
      );
      setResultMessage(res.message);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Could not process password reset right now.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">Reset your password</CardTitle>
        <CardDescription>
          Enter the email associated with your Lumora account and we&apos;ll send a reset link.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-sm text-ink"
          >
            <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {resultMessage && (
          <div className="flex items-start gap-2 rounded-xl border border-success/30 bg-success-soft px-3.5 py-3 text-sm text-ink">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <span>{resultMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">Email</Label>
            <Input
              id="forgot-email"
              type="email"
              required
              placeholder="student@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Send reset link
          </Button>
        </form>

        <p className="text-center text-sm text-muted">
          Remembered it?{" "}
          <Link href="/login" className="font-semibold text-teal hover:underline">
            Back to log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
