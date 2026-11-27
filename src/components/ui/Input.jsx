import { forwardRef, useId } from 'react';
import { cn } from '@/utils/cn';

export const Input = forwardRef(function Input(
  { className, label, error, hint, id, required, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-[13px] font-medium text-[var(--sp-text-primary)]"
        >
          {label}
          {required ? (
            <span className="ml-0.5 text-[#DC2626]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'block h-9 w-full rounded-[7px] border bg-white px-3 text-[13px] text-[var(--sp-text-primary)]',
          'placeholder:text-[var(--sp-text-muted)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] focus-visible:border-[var(--sp-accent)]',
          'disabled:cursor-not-allowed disabled:bg-[var(--sp-bg-secondary)] disabled:text-[var(--sp-text-subtle)]',
          error
            ? 'border-[#DC2626] focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]'
            : 'border-[var(--sp-border-strong)]',
          className,
        )}
        {...props}
      />
      {hint && !error ? (
        <p id={hintId} className="mt-1 text-[11px] text-[var(--sp-text-secondary)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-[12px] text-[#B91C1C]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
