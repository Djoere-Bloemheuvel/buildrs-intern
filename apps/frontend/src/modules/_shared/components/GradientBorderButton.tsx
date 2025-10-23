import React from 'react';
import { Button } from '@newbuildrs/ui';
import { LucideIcon } from 'lucide-react';

interface GradientBorderButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  variant?: 'light' | 'dark' | 'gradient';
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  loading?: boolean;
}

export function GradientBorderButton({
  children,
  onClick,
  disabled = false,
  className = '',
  icon: Icon,
  iconPosition = 'left',
  variant = 'light',
  size = 'md',
  type = 'button',
  loading = false
}: GradientBorderButtonProps) {
  const sizeClasses = {
    sm: 'px-4 py-1.5 text-sm',
    md: 'px-6 py-2 text-sm',
    lg: 'px-8 py-2.5 text-base'
  };

  const gradientClasses = variant === 'gradient'
    ? 'bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-[3px]'
    : variant === 'dark' 
    ? 'bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-[2px]'
    : 'bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-[1px]';

  const backgroundClasses = variant === 'gradient'
    ? 'bg-gray-900 hover:bg-gray-900 active:bg-gray-900'
    : variant === 'dark'
    ? 'bg-gray-900 hover:bg-gray-800 active:bg-gray-800'
    : 'bg-background hover:bg-muted active:bg-muted';

  const textClasses = variant === 'gradient'
    ? 'text-white'
    : variant === 'dark'
    ? 'text-white'
    : 'text-foreground';

  const borderRadius = size === 'lg' ? 'rounded-lg' : 'rounded-md';

  return (
    <div className="relative">
      <div className={`absolute inset-0 ${borderRadius} ${gradientClasses}`}>
        <div className={`h-full w-full ${borderRadius} ${backgroundClasses}`}></div>
      </div>
      <Button
        type={type}
        onClick={onClick}
        disabled={disabled || loading}
        className={`
          relative 
          ${sizeClasses[size]} 
          font-semibold 
          ${backgroundClasses}
          ${textClasses}
          border-0 
          ${borderRadius} 
          transition-none
          disabled:opacity-50
          hover:scale-100
          active:scale-100
          focus:ring-0
          focus:ring-offset-0
          focus-visible:ring-0
          focus-visible:ring-offset-0
          ${className}
        `}
      >
        {loading ? (
          <div className="flex items-center">
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
            {children}
          </div>
        ) : (
          <div className="flex items-center">
            {Icon && iconPosition === 'left' && (
              <Icon className="h-4 w-4 mr-2" />
            )}
            {children}
            {Icon && iconPosition === 'right' && (
              <Icon className="h-4 w-4 ml-2" />
            )}
          </div>
        )}
      </Button>
    </div>
  );
}