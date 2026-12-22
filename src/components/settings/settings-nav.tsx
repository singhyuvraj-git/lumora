"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const SETTINGS_TABS = [
  { href: "/settings/profile", label: "Academic Profile" },
  { href: "/settings/preferences", label: "Study Preferences" },
  { href: "/settings/account", label: "Account & Privacy" },
];

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap gap-2 border-b border-border pb-3 mb-6">
      {SETTINGS_TABS.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-teal text-teal-fg"
                : "bg-paper-warm text-ink-soft hover:text-ink"
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
