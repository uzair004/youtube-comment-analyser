import React, { forwardRef, InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string | boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ error, className = '', ...props }, ref) => {
    const hasError = Boolean(error);

    return (
      <div className="w-full">
        <input
          ref={ref}
          className={`
            w-full
            px-4 py-2
            rounded-xl
            border
            bg-white dark:bg-card
            text-foreground
            placeholder:text-muted-foreground
            transition-colors duration-200
            focus:outline-none focus:ring-2 focus:ring-offset-0
            ${
              hasError
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                : 'border-border focus:border-primary-500 focus:ring-primary-500/20'
            }
            disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted
            ${className}
          `.trim()}
          {...props}
        />
        {typeof error === 'string' && error && (
          <p className="mt-1.5 text-sm text-red-500">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
