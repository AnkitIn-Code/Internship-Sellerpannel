import { forwardRef, useId } from 'react';
import { cn } from '@/utils/cn';

export const Select = forwardRef(function Select(
  {
    className,
    label,
    error,
    hint,
    id,
    required,
    options,
    placeholderOption,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;

  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={selectId}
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
      <select
        ref={ref}
        id={selectId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'block h-9 w-full rounded-[7px] border bg-white px-2.5 text-[13px] text-[var(--sp-text-primary)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] focus-visible:border-[var(--sp-accent)]',
          'disabled:cursor-not-allowed disabled:bg-[var(--sp-bg-secondary)] disabled:text-[var(--sp-text-subtle)]',
          error
            ? 'border-[#DC2626] focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]'
            : 'border-[var(--sp-border-strong)]',
          className,
        )}
        {...props}
      >
        {placeholderOption !== undefined ? (
          <option value="">{placeholderOption}</option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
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
