import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-r from-cyan-600 via-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 hover:brightness-110 dark:from-cyan-500 dark:via-indigo-500 dark:to-violet-500',
        secondary:
          'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15',
        outline:
          'border border-slate-200/90 bg-white/90 text-slate-700 hover:border-indigo-300 hover:bg-slate-50 dark:border-white/12 dark:bg-[#0c0c0f] dark:text-zinc-200 dark:hover:border-white/25 dark:hover:bg-[#16161b]',
        ghost:
          'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
        destructive:
          'bg-rose-600 text-white hover:bg-rose-500 shadow-sm shadow-rose-500/20',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-lg',
        md: 'h-9.5 px-4 text-sm',
        lg: 'h-11 px-5 text-sm font-semibold',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button: React.FC<ButtonProps> = ({
  className,
  variant,
  size,
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    className={cn(buttonVariants({ variant, size }), className)}
    {...props}
  />
);
