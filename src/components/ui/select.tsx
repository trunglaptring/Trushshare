import type { Ref, SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  ref?: Ref<HTMLSelectElement>;
  hasError?: boolean;
}

export function Select({
  className,
  hasError = false,
  ref,
  children,
  ...props
}: SelectProps) {
  return (
    <select
      ref={ref}
      className={cn(
        "h-10 w-full rounded-lg border bg-surface px-3 text-sm text-ink transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
        "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60",
        hasError
          ? "border-red-500 focus-visible:outline-red-600"
          : "border-border-strong hover:border-ink-muted",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
