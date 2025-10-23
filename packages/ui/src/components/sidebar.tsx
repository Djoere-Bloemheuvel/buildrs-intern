import * as React from 'react';
import { X } from 'lucide-react';
import { Button } from './button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';
import { cn } from '../lib/utils';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  className?: string;
}

export function Sidebar({ isOpen = true, onClose, children, className }: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && onClose && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-16 border-r bg-background transition-transform duration-300 ease-in-out md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          className
        )}
      >
        <div className="flex h-full flex-col">
          {/* Mobile close button */}
          {onClose && (
            <div className="flex h-14 items-center justify-end px-4 md:hidden">
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close sidebar">
                <X className="h-5 w-5" />
              </Button>
            </div>
          )}
          
          {/* Sidebar content */}
          <div className="flex-1 overflow-auto p-2">
            {children}
          </div>
        </div>
      </aside>
    </>
  );
}

interface SidebarNavProps {
  items: Array<{
    title: string;
    href: string;
    icon?: React.ComponentType<{ className?: string }>;
    isActive?: boolean;
  }>;
  className?: string;
}

export function SidebarNav({ items, className }: SidebarNavProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <nav className={cn('space-y-2', className)}>
        {items.map((item, index) => (
          <Tooltip key={index}>
            <TooltipTrigger asChild>
              <a
                href={item.href}
                className={cn(
                  'flex items-center justify-center w-12 h-12 rounded-lg transition-all duration-200 hover:bg-accent hover:text-accent-foreground hover:scale-105',
                  item.isActive && 'bg-accent text-accent-foreground shadow-sm'
                )}
                aria-current={item.isActive ? 'page' : undefined}
                aria-label={item.title}
              >
                {item.icon && <item.icon className="h-5 w-5" />}
              </a>
            </TooltipTrigger>
            <TooltipContent 
              side="right" 
              sideOffset={8}
              className="bg-popover text-popover-foreground border shadow-md"
            >
              <p className="font-medium">{item.title}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </nav>
    </TooltipProvider>
  );
}
