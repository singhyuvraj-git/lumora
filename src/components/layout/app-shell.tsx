"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Compass,
  Coffee,
  FolderOpen,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sparkles,
  Timer,
  TrendingUp,
  User,
  Video,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { cn, formatSeconds } from "@/lib/utils";
import { useFocusTimer } from "@/components/focus/focus-provider";

export interface AppShellUser {
  id: string;
  name: string;
  email: string;
  role: "STUDENT" | "ADMIN";
  profile: {
    category: "SCHOOL" | "COLLEGE";
    schoolGrade: number | null;
    board: string | null;
    collegeYear: number | null;
    semester: number | null;
    program: string | null;
    learningMode: "EXAM" | "EXPLORATION";
  } | null;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-courses", label: "My Courses", icon: BookOpen },
  { href: "/courses", label: "Catalogue", icon: Compass },
  { href: "/study", label: "Study Studio", icon: Sparkles },
  { href: "/library", label: "Library", icon: FolderOpen },
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/focus", label: "Focus", icon: Timer },
  { href: "/break", label: "Break Zone", icon: Coffee },
  { href: "/resources", label: "Resources", icon: Video },
  { href: "/settings/profile", label: "Settings", icon: Settings },
];

export function AppShell({
  user,
  children,
}: {
  user: AppShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mode, setMode] = useState<"EXAM" | "EXPLORATION">(
    user.profile?.learningMode ?? "EXAM"
  );
  const [switchingMode, setSwitchingMode] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const focusTimer = useFocusTimer();

  useEffect(() => {
    setHydrated(true);
  }, []);

  const levelBadge = user.profile
    ? user.profile.category === "SCHOOL"
      ? `Class ${user.profile.schoolGrade ?? ""}${
          user.profile.board ? ` · ${user.profile.board}` : ""
        }`
      : `College · Year ${user.profile.collegeYear ?? ""}`
    : "Student";

  async function handleModeChange(nextMode: "EXAM" | "EXPLORATION") {
    if (nextMode === mode || switchingMode) return;
    setSwitchingMode(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        json: { learningMode: nextMode },
      });
      setMode(nextMode);
      toast.success(
        nextMode === "EXAM"
          ? "Switched to Exam & Grade-Focused mode"
          : "Switched to Exploration & Conceptual mode"
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not switch learning mode."
      );
    } finally {
      setSwitchingMode(false);
    }
  }

  async function handleLogout() {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      window.location.assign("/login");
    } catch {
      toast.error("Could not log out cleanly. Please refresh.");
    }
  }

  function isActive(href: string) {
    if (href === "/settings/profile") {
      return pathname.startsWith("/settings");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-paper flex flex-col lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-teal focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-teal-fg focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-surface/80 backdrop-blur-sm">
        <div className="flex h-16 items-center px-5 border-b border-border">
          <Logo href="/dashboard" size="sm" />
        </div>
        <nav
          aria-label="Primary navigation"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-teal-soft text-teal"
                    : "text-ink-soft hover:bg-paper-warm hover:text-ink"
                )}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive("/admin")
                  ? "bg-teal-soft text-teal"
                  : "text-ink-soft hover:bg-paper-warm hover:text-ink"
              )}
            >
              <Shield className="h-4.5 w-4.5 shrink-0" />
              <span>Admin</span>
            </Link>
          )}
        </nav>
        <div className="border-t border-border p-4">
          <div className="rounded-xl bg-paper-warm p-3 text-xs space-y-1">
            <div className="font-semibold text-ink truncate">{user.name}</div>
            <div className="text-muted truncate">{levelBadge}</div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-0">
        {/* Top Bar */}
        <header
          data-hydrated={hydrated ? "true" : "false"}
          className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-paper/90 backdrop-blur-md px-4 sm:px-6"
        >
          <div className="flex items-center gap-3 lg:hidden">
            <Logo href="/dashboard" size="sm" />
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-muted">
            <Badge variant="teal">{levelBadge}</Badge>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
            {/* Learning Mode Switcher */}
            <div
              role="group"
              aria-label="Learning mode"
              className="hidden sm:inline-flex items-center rounded-xl border border-border bg-surface p-0.5 text-xs font-medium"
            >
              <button
                type="button"
                disabled={switchingMode}
                onClick={() => handleModeChange("EXAM")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                  mode === "EXAM"
                    ? "bg-teal text-teal-fg"
                    : "text-muted hover:text-ink"
                )}
              >
                Exam Mode
              </button>
              <button
                type="button"
                disabled={switchingMode}
                onClick={() => handleModeChange("EXPLORATION")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                  mode === "EXPLORATION"
                    ? "bg-saffron text-[#1B1F3B] font-semibold"
                    : "text-muted hover:text-ink"
                )}
              >
                Explore Mode
              </button>
            </div>

            {/* Theme Toggle */}
            <ThemeToggle variant="outline" className="h-9 w-9" />

            {/* Mini Focus Link / Live Timer */}
            <Button
              variant={focusTimer.phase !== "idle" ? "primary" : "outline"}
              size="sm"
              asChild
            >
              <Link href="/focus" className="gap-1.5">
                <Timer className="h-3.5 w-3.5" />
                {focusTimer.phase !== "idle" ? (
                  <span className="font-mono text-xs">
                    {formatSeconds(focusTimer.remainingSec)}
                    {focusTimer.isPaused ? " (Paused)" : ""}
                  </span>
                ) : (
                  <span className="hidden sm:inline">Focus</span>
                )}
              </Link>
            </Button>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label="Account menu"
                  className="gap-2"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[110px] truncate">{user.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="text-ink font-semibold truncate">
                    {user.name}
                  </div>
                  <div className="text-[11px] font-normal text-muted truncate">
                    {user.email}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings/profile">Profile &amp; Level</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings/preferences">Study Preferences</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings/account">Account &amp; Privacy</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-danger focus:text-danger"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-6xl w-full mx-auto"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {[
            { href: "/dashboard", label: "Home", icon: LayoutDashboard },
            { href: "/my-courses", label: "Courses", icon: BookOpen },
            { href: "/study", label: "Study", icon: Sparkles },
            { href: "/focus", label: "Focus", icon: Timer },
          ].map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-medium",
                  active ? "text-teal bg-teal-soft/60" : "text-muted"
                )}
              >
                <Icon className="h-4.5 w-4.5 mb-0.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            aria-label="Open more navigation"
            aria-expanded={mobileMoreOpen}
            onClick={() => setMobileMoreOpen(true)}
            className="flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-medium text-muted cursor-pointer"
          >
            <Menu className="h-4.5 w-4.5 mb-0.5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="lg:hidden fixed inset-0 z-50 bg-ink/40 flex justify-end"
        >
          <div className="w-72 bg-surface h-full p-5 flex flex-col justify-between shadow-xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <span className="font-serif font-bold text-lg">Menu</span>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg hover:bg-paper-warm cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-1">
                {[
                  { href: "/courses", label: "Course Catalogue", icon: Compass },
                  { href: "/library", label: "Study Library", icon: Library },
                  { href: "/progress", label: "Progress & Mastery", icon: TrendingUp },
                  { href: "/break", label: "Break Zone", icon: Coffee },
                  { href: "/resources", label: "Videos & Resources", icon: Video },
                  { href: "/settings/profile", label: "Settings", icon: Settings },
                  ...(user.role === "ADMIN"
                    ? [{ href: "/admin", label: "Admin", icon: Shield }]
                    : []),
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMoreOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-paper-warm"
                    >
                      <Icon className="h-4 w-4 text-teal" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
              <div className="mt-5 pt-4 border-t border-border space-y-2">
                <div className="text-xs font-semibold text-muted">Learning Mode</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleModeChange("EXAM")}
                    className={cn(
                      "rounded-lg py-2 text-xs font-medium border cursor-pointer",
                      mode === "EXAM"
                        ? "bg-teal text-teal-fg border-teal"
                        : "border-border text-ink"
                    )}
                  >
                    Exam Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange("EXPLORATION")}
                    className={cn(
                      "rounded-lg py-2 text-xs font-medium border cursor-pointer",
                      mode === "EXPLORATION"
                        ? "bg-saffron text-[#1B1F3B] border-saffron font-semibold"
                        : "border-border text-ink"
                    )}
                  >
                    Explore Mode
                  </button>
                </div>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="w-full text-danger border-danger/30"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
