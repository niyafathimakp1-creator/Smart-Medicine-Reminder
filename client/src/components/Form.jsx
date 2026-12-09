import { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

export function Field({ label, htmlFor, error, hint, required, className, children }) {
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={htmlFor} className="label-base">
          {label}
          {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="mt-1.5 flex items-start gap-1 text-xs font-medium text-rose-600" role="alert">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

const invalidClasses = 'border-rose-300 focus:border-rose-400 focus:ring-rose-100';

export const Input = forwardRef(function Input(
  { label, error, hint, required, className, id, icon: Icon, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required}>
      <div className="relative">
        {Icon ? (
          <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        ) : null}
        <input
          ref={ref}
          id={inputId}
          className={cn('input-base', Icon && 'pl-10', error && invalidClasses, className)}
          aria-invalid={error ? 'true' : undefined}
          {...props}
        />
      </div>
    </Field>
  );
});

export const Select = forwardRef(function Select(
  { label, error, hint, required, className, id, children, ...props },
  ref,
) {
  const autoId = useId();
  const selectId = id || autoId;
  return (
    <Field label={label} htmlFor={selectId} error={error} hint={hint} required={required}>
      <select
        ref={ref}
        id={selectId}
        className={cn('input-base appearance-none bg-[length:16px] pr-9', error && invalidClasses, className)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 0.75rem center',
        }}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, required, className, id, ...props },
  ref,
) {
  const autoId = useId();
  const textareaId = id || autoId;
  return (
    <Field label={label} htmlFor={textareaId} error={error} hint={hint} required={required}>
      <textarea
        ref={ref}
        id={textareaId}
        className={cn('input-base min-h-[88px] resize-y', error && invalidClasses, className)}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      />
    </Field>
  );
});
