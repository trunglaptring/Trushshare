import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  Ref,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("text-sm font-medium text-ink", className)}
      {...props}
    />
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>;
  hasError?: boolean;
}

export function Input({
  className,
  hasError = false,
  ref,
  ...props
}: InputProps) {
  return (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-lg border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
        "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60",
        hasError
          ? "border-red-500 focus-visible:outline-red-600"
          : "border-border-strong hover:border-ink-muted",
        className,
      )}
      {...props}
    />
  );
}

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: Ref<HTMLTextAreaElement>;
  hasError?: boolean;
}

export function Textarea({
  className,
  hasError = false,
  ref,
  ...props
}: TextareaProps) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "min-h-24 w-full rounded-lg border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
        "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60",
        hasError
          ? "border-red-500 focus-visible:outline-red-600"
          : "border-border-strong hover:border-ink-muted",
        className,
      )}
      {...props}
    />
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p role="alert" className="text-xs font-medium text-red-700">
      {message}
    </p>
  );
}
