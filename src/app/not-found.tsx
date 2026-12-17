import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-soft text-teal">
        <Compass className="h-6 w-6" />
      </div>
      <h1 className="font-serif text-3xl font-bold text-ink">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The page or study material you are looking for doesn&apos;t exist or may have been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link href="/courses">Browse courses</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
