import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { getSessionUser } from "@/server/auth/guards";

export async function MarketingHeader() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo href="/" />
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-ink-soft">
            <Link href="/courses" className="hover:text-teal transition-colors">
              Courses
            </Link>
            <Link href="/privacy" className="hover:text-teal transition-colors">
              Privacy &amp; Safety
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle variant="ghost" className="h-9 w-9" />
          {user ? (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/courses">Catalogue</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Start learning free</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
