"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import {
  AlertCircle,
  Flag,
  Loader2,
  Send,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { MarkdownContent } from "@/components/learning/markdown-content";
import { VideoResultsPanel } from "@/components/resources/video-results-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface DoubtPanelRequest {
  source: { type: "lesson" | "material" | "document"; id: string };
  selectedText: string;
  surroundingText?: string;
  heading?: string;
  topicHint?: string;
}

interface ChatMsg {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
}

export function DoubtPanel({
  request,
  onClose,
}: {
  request: DoubtPanelRequest;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [followUp, setFollowUp] = useState("");
  const [sendingFollowUp, setSendingFollowUp] = useState(false);
  const [showVideos, setShowVideos] = useState(false);
  const [markedConfusing, setMarkedConfusing] = useState(false);

  // Move focus without scrolling the lesson page!
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Close on outside click (ignore clicks inside Radix dialogs e.g. video player)
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest("[role='dialog']")) return;
      if (target.closest("[data-explain-trigger]")) return;
      onClose();
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [onClose]);

  // Initial explanation fetch
  useEffect(() => {
    let cancelled = false;

    async function ask() {
      setLoadingInitial(true);
      setErrorMsg(null);
      setConversationId(null);
      setMessages([]);
      setShowVideos(false);

      try {
        const res = await apiFetch<{
          conversation: { id: string; messages: ChatMsg[] };
        }>("/api/ai/doubt", {
          method: "POST",
          json: {
            source: request.source,
            selectedText: request.selectedText,
            surroundingText: request.surroundingText,
            heading: request.heading,
          },
        });
        if (!cancelled) {
          setConversationId(res.conversation.id);
          setMessages(res.conversation.messages);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof ApiClientError
              ? err.message
              : "Could not explain this excerpt right now."
          );
        }
      } finally {
        if (!cancelled) setLoadingInitial(false);
      }
    }

    ask();
    return () => {
      cancelled = true;
    };
  }, [request]);

  async function handleSendFollowUp(e: React.FormEvent) {
    e.preventDefault();
    const text = followUp.trim();
    if (!text || !conversationId || sendingFollowUp) return;

    const optimisticUser: ChatMsg = {
      id: `temp-${Date.now()}`,
      role: "USER",
      content: text,
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setFollowUp("");
    setSendingFollowUp(true);

    try {
      const res = await apiFetch<{ assistantMessage: ChatMsg }>(
        `/api/ai/conversations/${conversationId}/messages`,
        {
          method: "POST",
          json: { message: text },
        }
      );
      setMessages((prev) => [...prev, res.assistantMessage]);
      inputRef.current?.focus({ preventScroll: true });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not send follow-up question."
      );
    } finally {
      setSendingFollowUp(false);
    }
  }

  async function handleMarkConfusing() {
    if (markedConfusing) return;
    try {
      if (request.source.type === "lesson") {
        await apiFetch("/api/ai/confusing", {
          method: "POST",
          json: { lessonId: request.source.id },
        });
      }
      setMarkedConfusing(true);
      toast.success("Noted — we'll prioritise this topic for revision.");
    } catch {
      toast.error("Could not save feedback.");
    }
  }

  if (typeof document === "undefined") return null;

  const videoTopic =
    request.topicHint ||
    request.heading ||
    request.selectedText.slice(0, 60);

  return createPortal(
    <div
      ref={panelRef}
      tabIndex={-1}
      role="region"
      aria-label="AI explanation panel"
      data-testid="doubt-panel"
      className="fixed bottom-0 inset-x-0 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 w-full sm:w-[430px] max-h-[80vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-border bg-surface shadow-[var(--shadow-lift)] outline-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 bg-paper-warm/70 rounded-t-2xl">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 text-teal shrink-0" />
          <span className="font-serif text-sm font-semibold text-ink truncate">
            Explain this line
          </span>
        </div>
        <button
          type="button"
          aria-label="Close explanation"
          onClick={onClose}
          className="rounded-lg p-1 text-muted hover:bg-surface hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Selected Excerpt Quote */}
      <div className="px-4 py-2.5 bg-teal-soft/50 border-b border-border text-xs text-ink-soft line-clamp-2 italic">
        &ldquo;{request.selectedText}&rdquo;
      </div>

      {/* Conversation Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm">
        {loadingInitial && (
          <div className="flex items-center gap-2.5 text-xs text-muted py-6 justify-center">
            <Loader2 className="h-4 w-4 animate-spin text-teal" />
            <span>Unpacking this in plain language…</span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs text-ink flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {messages
          .filter((_, idx) => idx > 0) // hide synthetic initial prompt since quote is shown above
          .map((m) => (
            <div
              key={m.id}
              className={
                m.role === "USER"
                  ? "ml-8 rounded-2xl bg-teal text-teal-fg px-3.5 py-2 text-xs"
                  : "rounded-2xl border border-border bg-paper/60 px-3.5 py-2.5 text-xs"
              }
            >
              {m.role === "USER" ? (
                m.content
              ) : (
                <MarkdownContent
                  markdown={m.content}
                  className="text-xs leading-relaxed"
                />
              )}
            </div>
          ))}

        {sendingFollowUp && (
          <div className="flex items-center gap-2 text-xs text-muted pl-1">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal" />
            <span>Thinking…</span>
          </div>
        )}

        {showVideos && (
          <div className="pt-2 border-t border-border space-y-2">
            <div className="text-xs font-semibold text-ink">
              Recommended videos for &ldquo;{videoTopic}&rdquo;
            </div>
            <VideoResultsPanel
              topic={videoTopic}
              lessonId={
                request.source.type === "lesson" ? request.source.id : undefined
              }
              compact
            />
          </div>
        )}
      </div>

      {/* Follow-up Input & Footer Actions */}
      <div className="border-t border-border p-3 space-y-2 bg-surface rounded-b-2xl">
        {conversationId && (
          <form onSubmit={handleSendFollowUp} className="flex gap-2">
            <Input
              ref={inputRef}
              placeholder="Ask a follow-up question…"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              className="h-9 text-xs"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!followUp.trim() || sendingFollowUp}
              aria-label="Send follow-up"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        )}

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setShowVideos((v) => !v)}
            className="inline-flex items-center gap-1 font-medium text-teal hover:underline cursor-pointer"
          >
            <Video className="h-3.5 w-3.5" />
            {showVideos ? "Hide videos" : "Still confused? Find a video"}
          </button>

          {request.source.type === "lesson" && (
            <button
              type="button"
              disabled={markedConfusing}
              onClick={handleMarkConfusing}
              className="inline-flex items-center gap-1 text-muted hover:text-ink disabled:text-success cursor-pointer"
            >
              <Flag className="h-3 w-3" />
              {markedConfusing ? "Marked for revision" : "Mark as confusing"}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
