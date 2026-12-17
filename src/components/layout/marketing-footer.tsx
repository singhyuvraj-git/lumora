import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-paper-warm/50 mt-20">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo href="/" showTagline size="sm" />
            <p className="text-xs text-muted leading-relaxed max-w-xs">
              A free, personalised learning companion built for school and
              college students. No ads, no paywalls, no manipulative streaks.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-ink mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li>
                <Link href="/courses" className="hover:text-teal transition-colors">
                  Course Catalogue
                </Link>
              </li>
              <li>
                <Link href="/study" className="hover:text-teal transition-colors">
                  AI Study Studio
                </Link>
              </li>
              <li>
                <Link href="/focus" className="hover:text-teal transition-colors">
                  Focus &amp; Pomodoro
                </Link>
              </li>
              <li>
                <Link href="/break" className="hover:text-teal transition-colors">
                  Break Zone
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-ink mb-3">Account</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li>
                <Link href="/register" className="hover:text-teal transition-colors">
                  Create free account
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-teal transition-colors">
                  Log in
                </Link>
              </li>
              <li>
                <Link href="/forgot-password" className="hover:text-teal transition-colors">
                  Reset password
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-ink mb-3">Trust &amp; Privacy</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li>
                <Link href="/privacy" className="hover:text-teal transition-colors">
                  Student &amp; Minor Privacy
                </Link>
              </li>
              <li>
                <span className="text-xs text-muted">
                  100% free for every student
                </span>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <p>© {new Date().getFullYear()} Lumora. Built for thoughtful learning.</p>
          <p>Sample courses are clearly labelled; AI requires configured provider keys.</p>
        </div>
      </div>
    </footer>
  );
}
