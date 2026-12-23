import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-teal focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-teal-fg focus:shadow-lg"
      >
        Skip to main content
      </a>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo href="/" />
        <div className="flex items-center gap-3">
          <Link
            href="/courses"
            className="text-sm font-medium text-muted hover:text-teal transition-colors"
          >
            Browse courses
          </Link>
          <ThemeToggle variant="ghost" className="h-9 w-9" />
        </div>
      </header>
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6"
      >
        {children}
      </main>
    </div>
  );
}
