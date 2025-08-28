/**
 * 배지 컴포넌트
 */

import React from 'react';
import { cn } from './utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 배지 변형 */
  variant?:
    | 'default'
    | 'secondary'
    | 'destructive'
    | 'outline'
    | 'success'
    | 'warning'
    | 'info'
    | 'error';
  /** 배지 크기 */
  size?: 'default' | 'sm' | 'lg';
  /** 자식 요소 */
  children?: React.ReactNode;
}

const badgeVariants = {
  default: 'border-transparent bg-blue-600 text-white hover:bg-blue-700',
  secondary: 'border-transparent bg-gray-100 text-gray-900 hover:bg-gray-200',
  destructive: 'border-transparent bg-red-600 text-white hover:bg-red-700',
  outline: 'border-gray-300 text-gray-700',
  success: 'border-transparent bg-green-600 text-white hover:bg-green-700',
  warning: 'border-transparent bg-yellow-500 text-white hover:bg-yellow-600',
  info: 'border-transparent bg-blue-500 text-white hover:bg-blue-600',
  error: 'border-transparent bg-red-600 text-white hover:bg-red-700',
};

const badgeSizes = {
  default: 'px-2.5 py-0.5 text-xs',
  sm: 'px-2 py-0.5 text-xs',
  lg: 'px-3 py-1 text-sm',
};

/**
 * 배지 컴포넌트
 */
export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
          badgeVariants[variant],
          badgeSizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

Badge.displayName = 'Badge';
