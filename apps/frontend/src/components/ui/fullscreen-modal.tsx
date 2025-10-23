import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@newbuildrs/ui';
import { cn } from '@/lib/utils';

interface FullscreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
  showCloseButton?: boolean;
  actionBar?: React.ReactNode;
}

export const FullscreenModal: React.FC<FullscreenModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  className,
  showCloseButton = true,
  actionBar
}) => {
  // Handle ESC key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center gap-4">
          {title && (
            <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          )}
        </div>
        
        {showCloseButton && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Content */}
      <div className={cn("flex-1 overflow-hidden", className)}>
        {children}
      </div>

      {/* Action Bar */}
      {actionBar && (
        <div className="flex items-center justify-end gap-3 p-6 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          {actionBar}
        </div>
      )}
    </div>
  );
};

interface FullscreenModalContentProps {
  className?: string;
  children: React.ReactNode;
}

export const FullscreenModalContent: React.FC<FullscreenModalContentProps> = ({
  className,
  children
}) => {
  return (
    <div className={cn("h-full overflow-auto p-6", className)}>
      {children}
    </div>
  );
};

interface FullscreenModalHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export const FullscreenModalHeader: React.FC<FullscreenModalHeaderProps> = ({
  title,
  subtitle,
  actions
}) => {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
        {subtitle && (
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
};