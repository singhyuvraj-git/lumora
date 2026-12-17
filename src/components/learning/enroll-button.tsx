"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, BookOpen } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EnrollButtonProps {
  courseSlug: string;
  isLoggedIn: boolean;
  isEnrolled: boolean;
  resumeLessonId: string | null;
  autoEnroll?: boolean;
}

export function EnrollButton({
  courseSlug,
  isLoggedIn,
  isEnrolled,
  resumeLessonId,
  autoEnroll = false,
}: EnrollButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const autoTriggeredRef = useRef(false);

  async function doEnroll() {
    setLoading(true);
    try {
      const res = await apiFetch<{
        resumeLessonId: string | null;
        courseSlug: string;
      }>(`/api/courses/${courseSlug}/enroll`, { method: "POST" });
      toast.success("Enrolled! Opening your first lesson.");
      if (res.resumeLessonId) {
        router.push(`/learn/${courseSlug}/${res.resumeLessonId}`);
      } else {
        router.refresh();
      }
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not enroll right now."
      );
      setLoading(false);
    }
  }

  useEffect(() => {
    if (autoEnroll && isLoggedIn && !isEnrolled && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      doEnroll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoEnroll, isLoggedIn, isEnrolled]);

  if (isEnrolled && resumeLessonId) {
    return (
      <Button size="lg" asChild>
        <Link href={`/learn/${courseSlug}/${resumeLessonId}`}>
          <BookOpen className="h-4 w-4" />
          Continue learning
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    );
  }

  const returnTarget = `/courses/${courseSlug}?enroll=1`;

  return (
    <>
      <Button
        size="lg"
        loading={loading}
        onClick={() => {
          if (!isLoggedIn) {
            setAuthDialogOpen(true);
            return;
          }
          doEnroll();
        }}
      >
        Enroll for Free
        <ArrowRight className="h-4 w-4" />
      </Button>

      <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a free account or log in to enroll</DialogTitle>
            <DialogDescription>
              Courses on Lumora are 100% free. Sign in so we can save your lesson
              progress, quiz scores, and AI study notes.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-5 flex flex-col sm:flex-row gap-3">
            <Button asChild className="flex-1">
              <Link href={`/register?next=${encodeURIComponent(returnTarget)}`}>
                Create free account
              </Link>
            </Button>
            <Button variant="secondary" asChild className="flex-1">
              <Link href={`/login?next=${encodeURIComponent(returnTarget)}`}>
                Log in
              </Link>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
