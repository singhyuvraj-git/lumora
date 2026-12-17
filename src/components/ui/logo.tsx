import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  showTagline?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function Logo({
  href = "/",
  showTagline = false,
  className,
  size = "md",
}: LogoProps) {
  const iconSize = size === "sm" ? 26 : size === "lg" ? 36 : 30;
  const textSize =
    size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" fill="#0E6E6E" />
        {/* Lantern / open book frame */}
        <path
          d="M10 23.5C10 19.5 13 17 18 17C23 17 26 19.5 26 23.5"
          stroke="#FBF8F3"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M18 17V26"
          stroke="#FBF8F3"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M10 24.5C12.5 23.3 15.2 23.3 18 24.5C20.8 23.3 23.5 23.3 26 24.5"
          stroke="#FBF8F3"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Warm spark above */}
        <path
          d="M18 7.5L19.4 11.1L23 12.5L19.4 13.9L18 17.5L16.6 13.9L13 12.5L16.6 11.1L18 7.5Z"
          fill="#F2A541"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif font-bold tracking-tight text-ink",
            textSize
          )}
        >
          Lumora
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-muted mt-0.5">
            Learn it your way.
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus-visible:rounded-lg">
      {content}
    </Link>
  );
}
