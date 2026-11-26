import React, { useEffect, useState } from 'react';
import { validateMark } from '@/engine/validation';
import { cn } from '@/lib/utils';

interface NumericInputProps {
  value: number | null;
  onChange: (nextValue: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  label?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  suffix?: string;
  allowZero?: boolean;
  hideSpinners?: boolean;
  customError?: string | null;
}

export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  min = 0,
  max,
  step = 0.5,
  placeholder = 'Pending',
  label,
  ariaLabel,
  disabled = false,
  className,
  inputClassName,
  suffix,
  allowZero = true,
  hideSpinners = false,
  customError = null,
}) => {
  const [text, setText] = useState<string>(value === null ? '' : String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(value === null ? '' : String(value));
    }
  }, [value, focused]);

  const parsedNum = text.trim() === '' ? null : Number(text);
  let inlineError: string | null = customError;

  if (!inlineError && text.trim() !== '') {
    if (parsedNum === null || !Number.isFinite(parsedNum)) {
      inlineError = 'Enter a valid number';
    } else if (parsedNum < min) {
      inlineError = min === 0 ? 'Cannot be negative' : `Minimum is ${min}`;
    } else if (!allowZero && parsedNum === 0) {
      inlineError = 'Must be greater than 0';
    } else if (max !== undefined) {
      const check = validateMark(parsedNum, max, label || ariaLabel || 'Value');
      if (!check.valid && check.error) {
        inlineError = check.error;
      }
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);

    if (raw.trim() === '') {
      onChange(null);
      return;
    }

    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    if (num < min) return;
    if (!allowZero && num === 0) return;
    if (max !== undefined && num > max + 1e-9) return;
    onChange(num);
  };

  const handleBlur = () => {
    setFocused(false);
    if (text.trim() === '') {
      onChange(null);
      return;
    }
    const num = Number(text);
    if (
      !Number.isFinite(num) ||
      num < min ||
      (!allowZero && num === 0) ||
      (max !== undefined && num > max + 1e-9)
    ) {
      setText(value === null ? '' : String(value));
    } else {
      setText(String(num));
    }
  };

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label ? (
        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          {label}
        </span>
      ) : null}
      <div className="relative flex items-center">
        <input
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          aria-label={ariaLabel || label || 'Numeric value'}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          onChange={handleChange}
          className={cn(
            'tabular-nums font-mono h-9.5 w-full rounded-xl border bg-white/95 px-3 text-sm font-semibold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 transition-all focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:bg-black dark:text-white dark:placeholder:text-zinc-500 dark:disabled:bg-zinc-950/60',
            inlineError
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500'
              : 'border-slate-200/90 focus:border-cyan-500 focus:ring-cyan-500/20 dark:border-white/12 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20',
            suffix ? 'pr-14' : '',
            hideSpinners || suffix
              ? '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
              : '',
            inputClassName
          )}
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-3 font-mono text-xs font-medium text-slate-400 dark:text-slate-500">
            {suffix}
          </span>
        ) : null}
      </div>
      {inlineError ? (
        <span className="text-[11px] font-medium text-red-600 dark:text-red-400">
          {inlineError}
        </span>
      ) : null}
    </div>
  );
};
