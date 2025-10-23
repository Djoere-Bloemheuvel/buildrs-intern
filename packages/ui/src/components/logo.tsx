import * as React from 'react';
import { cn } from '../lib/utils';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Logo({ className, size = 'md' }: LogoProps) {
  const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-8 w-8',
    lg: 'h-10 w-10',
  };

  const textSizeClasses = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={cn('flex items-center space-x-2', className)}>
      {/* Logo Circle with B */}
      <div
        className={cn(
          'flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white font-bold shadow-md',
          sizeClasses[size]
        )}
      >
        <span className={cn('font-semibold', textSizeClasses[size])}>B</span>
      </div>
      
      {/* Brand text */}
      <span className={cn('font-semibold tracking-tight', textSizeClasses[size])}>
        uildrs
      </span>
    </div>
  );
}
