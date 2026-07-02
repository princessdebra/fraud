import { cn } from "@/lib/cn";

/**
 * Minet logo — SVG recreation of the wave-"M" mark inside a rounded outline.
 * Brand red is fixed on the mark; the wordmark colour is controlled by the
 * surrounding text colour (currentColor) so it works on light and dark.
 *
 * If you have the official asset, drop it in `public/minet-logo.svg` and swap
 * <Mark/> for <img src="/minet-logo.svg" .../> — everything else stays.
 */
export function Logo({
  variant = "full",
  className,
  markClass = "h-8 w-auto",
}: {
  variant?: "full" | "mark";
  className?: string;
  markClass?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark className={markClass} />
      {variant === "full" && (
        <span className="text-2xl font-extrabold tracking-tight text-brand-600">Minet</span>
      )}
    </span>
  );
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 52 34" className={className} role="img" aria-label="Minet" fill="none">
      <rect x="1.5" y="1.5" width="49" height="31" rx="8" stroke="#E1121A" strokeWidth="3" />
      <path
        d="M11 24 C11 13, 13 11, 18 11 C22.5 11, 24 15.5, 26 20 C28 15.5, 29.5 11, 34 11 C39 11, 41 13, 41 24"
        stroke="#E1121A"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
