import { useState, useRef, useEffect } from 'react';
import { Badge } from '@newbuildrs/ui';
import { Plus, Check, X } from 'lucide-react';
import { Button } from '@newbuildrs/ui';

interface EditableStageHeaderProps {
  stageName: string;
  stageColor?: string;
  dealCount: number;
  onStageNameUpdate: (newName: string) => Promise<void>;
  onCreateDeal: () => void;
}

export const EditableStageHeader = ({
  stageName,
  stageColor,
  dealCount,
  onStageNameUpdate,
  onCreateDeal
}: EditableStageHeaderProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(stageName);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleDoubleClick = () => {
    setIsEditing(true);
    setEditValue(stageName);
  };

  const handleSave = async () => {
    if (editValue.trim() && editValue !== stageName) {
      setIsLoading(true);
      try {
        await onStageNameUpdate(editValue.trim());
        setIsEditing(false);
      } catch (error) {
        console.error('Failed to update stage name:', error);
        setEditValue(stageName); // Revert on error
      } finally {
        setIsLoading(false);
      }
    } else {
      setIsEditing(false);
      setEditValue(stageName);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditValue(stageName);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const handleBlur = () => {
    // Small delay to allow clicking save button
    setTimeout(() => {
      if (isEditing) {
        handleSave();
      }
    }, 150);
  };

  if (isEditing) {
    return (
      <div className="flex items-center justify-between p-4 bg-muted/30 border-b border-border">
        <div className="flex items-center gap-2 flex-1">
          <div className="flex items-center gap-2 flex-1">
            {stageColor && (
              <div 
                className="w-3 h-3 rounded-full flex-shrink-0" 
                style={{ backgroundColor: stageColor }}
              />
            )}
            <div className="flex items-center gap-1 flex-1">
              <input
                ref={inputRef}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
                className="font-semibold text-sm text-foreground bg-background border border-border rounded px-2 py-1 flex-1 min-w-0"
                disabled={isLoading}
              />
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSave}
                  disabled={isLoading}
                  className="h-6 w-6 p-0 text-green-600 hover:text-green-700"
                >
                  <Check className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancel}
                  disabled={isLoading}
                  className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs">
            {dealCount}
          </Badge>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={onCreateDeal}
          className="h-6 w-6 p-0 opacity-60 hover:opacity-100"
          disabled={isLoading}
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between p-4 bg-muted/30 border-b border-border">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2">
          {stageColor && (
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: stageColor }}
            />
          )}
          <h3 
            className="font-semibold text-sm text-foreground cursor-pointer hover:text-primary transition-colors select-none"
            onDoubleClick={handleDoubleClick}
            title="Dubbelklik om te bewerken"
          >
            {stageName}
          </h3>
        </div>
        <Badge variant="secondary" className="text-xs">
          {dealCount}
        </Badge>
      </div>
      
      <Button
        variant="ghost"
        size="sm"
        onClick={onCreateDeal}
        className="h-6 w-6 p-0 opacity-60 hover:opacity-100"
      >
        <Plus className="h-3 w-3" />
      </Button>
    </div>
  );
};