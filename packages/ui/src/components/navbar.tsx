import * as React from 'react';
import { Menu } from 'lucide-react';
import { Button } from './button';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';
import { cn } from '../lib/utils';

interface NavbarProps {
  title?: string;
  onMenuClick?: () => void;
  children?: React.ReactNode;
  className?: string;
  showLogo?: boolean;
  rightActions?: React.ReactNode;
}

export function Navbar({ title = 'Buildrs', onMenuClick, children, className, showLogo = true, rightActions }: NavbarProps) {
  return (
    <header
      className={cn(
        'fixed top-0 z-50 w-full border-b bg-background',
        className
      )}
    >
      <div className="container flex h-14 items-center">
        <div className="flex items-center space-x-4">
          {onMenuClick && (
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={onMenuClick}
              aria-label="Toggle menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          <div className="flex items-center space-x-2">
            {showLogo ? (
              <Logo size="sm" />
            ) : (
              <h1 className="text-lg font-semibold">{title}</h1>
            )}
          </div>
        </div>
        
        <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
          <div className="w-full flex-1 md:w-auto md:flex-none">
            {children}
          </div>
          <nav className="flex items-center space-x-2">
            <ThemeToggle />
            {rightActions}
          </nav>
        </div>
      </div>
    </header>
  );
}
