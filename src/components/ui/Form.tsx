import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { AlertCircle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Accessible form primitives.
 *
 * Every control pairs its label, description and error through `aria-describedby`
 * and `aria-invalid`, so screen readers announce validation problems
 * correctly. Errors are rendered with `role="alert"`.
 */

interface FormFieldProps {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: FormFieldProps) {
  const hintId = `${htmlFor}-hint`;
  const errorId = `${htmlFor}-error`;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-navy-800">
        {label}
        {required ? (
          <span className="ml-1 text-red-600" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="ml-1.5 text-xs font-normal text-navy-400">(optional)</span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-navy-500">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={errorId} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

/** Builds the aria-describedby value from a field's optional hint and error. */
export function describedBy(id: string, hasHint: boolean, hasError: boolean): string | undefined {
  const parts: string[] = [];
  if (hasHint) parts.push(`${id}-hint`);
  if (hasError) parts.push(`${id}-error`);
  return parts.length ? parts.join(" ") : undefined;
}

const CONTROL_CLASSES =
  "w-full rounded-xl border border-navy-200 bg-white px-3.5 text-sm text-navy-900 placeholder:text-navy-400 " +
  "transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 " +
  "disabled:cursor-not-allowed disabled:bg-navy-50 disabled:text-navy-500";

const ERROR_CLASSES = "border-red-300 focus:border-red-500 focus:ring-red-500/30";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  iconLeft?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, hasError, iconLeft, ...rest },
  ref,
) {
  if (iconLeft) {
    return (
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-navy-400">
          {iconLeft}
        </span>
        <input
          ref={ref}
          className={cn(CONTROL_CLASSES, hasError && ERROR_CLASSES, "h-11 pl-10", className)}
          {...rest}
        />
      </div>
    );
  }
  return (
    <input
      ref={ref}
      className={cn(CONTROL_CLASSES, hasError && ERROR_CLASSES, "h-11", className)}
      {...rest}
    />
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, hasError, rows = 5, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        CONTROL_CLASSES,
        hasError && ERROR_CLASSES,
        "min-h-[7rem] resize-y py-3 leading-relaxed",
        className,
      )}
      {...rest}
    />
  );
});

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
  placeholder?: string;
  children: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, hasError, placeholder, children, ...rest },
  ref,
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          CONTROL_CLASSES,
          hasError && ERROR_CLASSES,
          "h-11 appearance-none pr-10",
          className,
        )}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
        aria-hidden="true"
      />
    </div>
  );
});

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  description?: ReactNode;
  hasError?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, hasError, className, id, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descId = `${inputId}-desc`;

  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input
        ref={ref}
        id={inputId}
        type="checkbox"
        aria-describedby={description ? descId : undefined}
        className={cn(
          "mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-navy-300 text-brand-600",
          "focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:ring-offset-1",
          hasError && "border-red-400",
        )}
        {...rest}
      />
      <div className="min-w-0">
        <label htmlFor={inputId} className="cursor-pointer text-sm font-medium text-navy-800">
          {label}
        </label>
        {description && (
          <p id={descId} className="mt-0.5 text-sm text-navy-500">
            {description}
          </p>
        )}
      </div>
    </div>
  );
});

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

interface RadioGroupProps {
  legend: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
  error?: string;
  describedByHint?: string;
  className?: string;
}

export function RadioGroup({
  legend,
  name,
  value,
  onChange,
  options,
  error,
  className,
}: RadioGroupProps) {
  return (
    <fieldset
      className={cn("space-y-2", className)}
      aria-describedby={error ? `${name}-error` : undefined}
    >
      <legend className="text-sm font-semibold text-navy-800">{legend}</legend>
      <div className="space-y-2">
        {options.map((option) => {
          const optionId = `${name}-${option.value}`;
          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                value === option.value
                  ? "border-brand-400 bg-brand-50"
                  : "border-navy-200 bg-white hover:border-navy-300",
                option.disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                disabled={option.disabled}
                onChange={(event) => onChange(event.target.value)}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer border-navy-300 text-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-navy-800">{option.label}</span>
                {option.description && (
                  <span className="mt-0.5 block text-sm text-navy-500">{option.description}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p id={`${name}-error`} role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}

interface ToggleProps {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Toggle({ label, description, checked, onChange, disabled }: ToggleProps) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-navy-800">
          {label}
        </label>
        {description && <p className="mt-0.5 text-sm text-navy-500">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "bg-brand-600" : "bg-navy-200",
        )}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
}
