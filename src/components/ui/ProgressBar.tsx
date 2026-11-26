import React from 'react';
import { cn } from '@/lib/utils';

export const ProgressBar: React.FC<{
  value: number;
  max: number;
  colorClass?: string;
  className?: string;
}> = ({
  value,
  max,
  colorClass = 'from-cyan-500 via-indigo-500 to-violet-500',
  className,
}) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className={cn(
        'h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10',
        className
      )}
    >
      <div
        className={cn(
          'h-full rounded-full bg-gradient-to-r transition-all duration-300 ease-out',
          colorClass
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};
