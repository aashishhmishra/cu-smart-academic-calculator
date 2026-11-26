import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CircularSGPAProps {
  value: number | null;
  partialValue?: number | null;
  maxValue?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  unitLabel?: string;
  decimals?: number;
  className?: string;
}

export const CircularSGPA: React.FC<CircularSGPAProps> = ({
  value,
  partialValue = null,
  maxValue = 10,
  size = 188,
  strokeWidth = 12,
  label = 'Overall SGPA',
  sublabel,
  unitLabel,
  decimals = 2,
  className,
}) => {
  const gradId = useId();
  const displayValue = value ?? partialValue;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio =
    displayValue !== null ? Math.min(1, Math.max(0, displayValue / maxValue)) : 0;
  const strokeDashoffset = circumference * (1 - ratio);

  const isPartialOnly = value === null && partialValue !== null;
  const isCompact = size <= 130;

  return (
    <div className={cn('relative inline-flex flex-col items-center justify-center', className)}>
      <div className="relative" style={{ width: size, height: size }}>
        {/* Ambient Ring Halo */}
        <div
          className={cn(
            'pointer-events-none absolute inset-3 rounded-full blur-2xl transition-opacity duration-500',
            isPartialOnly
              ? 'bg-amber-500/15'
              : 'bg-gradient-to-tr from-cyan-400/20 via-indigo-500/20 to-fuchsia-500/20'
          )}
        />
        <svg width={size} height={size} className="relative -rotate-90 transform">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isPartialOnly ? '#f59e0b' : '#22d3ee'} />
              <stop offset="50%" stopColor={isPartialOnly ? '#fb923c' : '#6366f1'} />
              <stop offset="100%" stopColor={isPartialOnly ? '#f97316' : '#ec4899'} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200/75 dark:text-white/10"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={cn(
              'font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-400',
              isCompact ? 'text-[9px]' : 'text-[10px]'
            )}
          >
            {isPartialOnly ? 'Partial' : label}
          </span>
          <span
            className={cn(
              'tabular-nums font-display font-extrabold tracking-tight text-slate-900 dark:text-white',
              isCompact ? 'mt-0 text-2xl' : 'mt-0.5 text-4xl'
            )}
          >
            {displayValue !== null ? displayValue.toFixed(decimals) : '—'}
          </span>
          <span
            className={cn(
              'font-mono font-medium text-slate-500 dark:text-slate-400',
              isCompact ? 'text-[10px]' : 'text-xs'
            )}
          >
            {unitLabel ?? `out of ${maxValue.toFixed(decimals === 0 ? 0 : 2)}`}
          </span>
          {sublabel && !isCompact ? (
            <span className="mt-1.5 max-w-[136px] truncate rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/12 dark:bg-[#111115] dark:text-zinc-300">
              {sublabel}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
};
