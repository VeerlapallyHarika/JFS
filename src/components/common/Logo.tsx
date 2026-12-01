import { HeartPulse } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";

export interface LogoProps {
  className?: string;
  /** Renders as a plain div (non-interactive contexts). */
  asText?: boolean;
  size?: "sm" | "md";
}

/** Brand mark used across public and authenticated surfaces. */
export function Logo({ className, asText = false, size = "md" }: LogoProps) {
  const iconSize = size === "sm" ? "h-7 w-7" : "h-9 w-9";
  const textSize = size === "sm" ? "text-base" : "text-lg";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex items-center justify-center rounded-xl gradient-brand text-white shadow-sm",
          iconSize,
        )}
      >
        <HeartPulse className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
      </span>
      <span className={cn("font-display font-bold tracking-tight text-navy-900", textSize)}>
        MediBridge <span className="gradient-brand-text">AI</span>
      </span>
    </span>
  );

  if (asText) return content;

  return (
    <Link to="/" aria-label="MediBridge AI home" className="rounded-lg">
      {content}
    </Link>
  );
}
