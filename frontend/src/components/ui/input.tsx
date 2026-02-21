import * as React from "react"

import { cn } from "@/lib/utils"

export interface InputProps extends React.ComponentProps<"input"> {
  error?: string | boolean;
  label?: string;
  hideLabel?: boolean;
}

function Input({ className, type, error, label, hideLabel = false, id: providedId, ...props }: InputProps) {
  const generatedId = React.useId();
  const inputId = providedId || generatedId;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(error);

  const input = (
    <input
      type={type}
      id={inputId}
      data-slot="input"
      aria-invalid={hasError}
      aria-describedby={hasError && typeof error === 'string' ? errorId : undefined}
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        hasError
          ? "border-destructive ring-destructive/20 focus-visible:ring-destructive/40 focus-visible:border-destructive"
          : "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  );

  if (!label && !hasError) {
    return input;
  }

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className={hideLabel ? 'sr-only' : 'block text-sm font-medium text-muted-foreground mb-1'}
        >
          {label}
        </label>
      )}
      {input}
      {typeof error === 'string' && error && (
        <p id={errorId} role="alert" className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export { Input }
