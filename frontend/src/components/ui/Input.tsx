import React, { forwardRef, InputHTMLAttributes, useId } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string | boolean;
  label?: string;
  hideLabel?: boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ error, label, hideLabel = false, className = '', id: providedId, ...props }, ref) => {
    const generatedId = useId();
    const inputId = providedId || generatedId;
    const errorId = `${inputId}-error`;
    const hasError = Boolean(error);

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className={hideLabel ? 'sr-only' : 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'}
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={hasError}
          aria-describedby={hasError && typeof error === 'string' ? errorId : undefined}
          className={`
            w-full
            px-4 py-2
            rounded-xl
            border
            bg-white dark:bg-card
            text-foreground
            placeholder:text-muted-foreground
            transition-colors duration-200
            focus:outline-none focus:ring-2 focus:ring-offset-2
            ${
              hasError
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/50'
                : 'border-border focus:border-primary-500 focus:ring-primary-500/50'
            }
            disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted
            ${className}
          `.trim()}
          {...props}
        />
        {typeof error === 'string' && error && (
          <p id={errorId} role="alert" className="mt-1.5 text-sm text-red-500">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
