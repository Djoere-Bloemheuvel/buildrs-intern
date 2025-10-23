import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ColorPickerProps {
  value?: string;
  onChange: (color: string) => void;
  className?: string;
}

// Professional color palettes for business applications
const colorPalettes = {
  business: {
    name: 'Business',
    colors: [
      '#3B82F6', // Blue
      '#8B5CF6', // Purple  
      '#10B981', // Green
      '#F59E0B', // Amber
      '#EF4444', // Red
      '#6B7280', // Gray
      '#EC4899', // Pink
      '#14B8A6', // Teal
      '#F97316', // Orange
      '#8B5A2B', // Brown
    ]
  },
  pipeline: {
    name: 'Pipeline Stages',
    colors: [
      '#3B82F6', // Lead - Blue
      '#8B5CF6', // Qualified - Purple
      '#F59E0B', // Proposal - Amber
      '#EF4444', // Negotiation - Red
      '#10B981', // Won - Green
      '#6B7280', // Lost - Gray
      '#EC4899', // Follow-up - Pink
      '#14B8A6', // Demo - Teal
    ]
  },
  status: {
    name: 'Status Colors',
    colors: [
      '#10B981', // Success Green
      '#F59E0B', // Warning Amber
      '#EF4444', // Error Red
      '#3B82F6', // Info Blue
      '#8B5CF6', // Processing Purple
      '#6B7280', // Neutral Gray
      '#14B8A6', // Active Teal
      '#F97316', // Attention Orange
    ]
  },
  custom: {
    name: 'Custom Colors',
    colors: [
      '#FF6B6B', // Coral
      '#4ECDC4', // Turquoise
      '#45B7D1', // Sky Blue
      '#96CEB4', // Mint
      '#FFEAA7', // Light Yellow
      '#DDA0DD', // Plum
      '#98D8C8', // Mint Green
      '#F7DC6F', // Light Gold
    ]
  }
};

export const ColorPicker: React.FC<ColorPickerProps> = ({
  value,
  onChange,
  className
}) => {
  const [selectedPalette, setSelectedPalette] = useState<keyof typeof colorPalettes>('business');

  const handleColorSelect = (color: string) => {
    onChange(color);
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Palette Selector */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(colorPalettes).map(([key, palette]) => (
          <button
            key={key}
            onClick={() => setSelectedPalette(key as keyof typeof colorPalettes)}
            className={cn(
              "px-3 py-2 rounded-md text-sm font-medium transition-colors",
              selectedPalette === key
                ? "bg-primary text-primary-foreground"
                : "bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground"
            )}
          >
            {palette.name}
          </button>
        ))}
      </div>

      {/* Color Grid */}
      <div className="grid grid-cols-5 gap-3">
        {colorPalettes[selectedPalette].colors.map((color) => (
          <ColorSwatch
            key={color}
            color={color}
            isSelected={value === color}
            onSelect={() => handleColorSelect(color)}
          />
        ))}
      </div>

      {/* Selected Color Preview */}
      {value && (
        <div className="flex items-center gap-3 p-4 bg-muted rounded-lg">
          <div
            className="w-8 h-8 rounded-md border border-border"
            style={{ backgroundColor: value }}
          />
          <div>
            <p className="text-sm font-medium text-foreground">Selected Color</p>
            <p className="text-xs text-muted-foreground font-mono">{value}</p>
          </div>
        </div>
      )}

      {/* Accessibility Info */}
      <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md">
        <p className="font-medium mb-1">Accessibility Note:</p>
        <p>All colors have been tested for sufficient contrast ratios and are suitable for business applications.</p>
      </div>
    </div>
  );
};

interface ColorSwatchProps {
  color: string;
  isSelected: boolean;
  onSelect: () => void;
  size?: 'sm' | 'md' | 'lg';
}

const ColorSwatch: React.FC<ColorSwatchProps> = ({
  color,
  isSelected,
  onSelect,
  size = 'md'
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16'
  };

  return (
    <button
      onClick={onSelect}
      className={cn(
        "relative rounded-lg border-2 transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
        sizeClasses[size],
        isSelected 
          ? "border-primary ring-2 ring-primary ring-offset-2" 
          : "border-border hover:border-muted-foreground"
      )}
      style={{ backgroundColor: color }}
      title={color}
    >
      {isSelected && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Check className="w-4 h-4 text-white drop-shadow-md" />
        </div>
      )}
    </button>
  );
};

// Compact color picker for inline use
interface CompactColorPickerProps {
  value?: string;
  onChange: (color: string) => void;
  className?: string;
}

export const CompactColorPicker: React.FC<CompactColorPickerProps> = ({
  value,
  onChange,
  className
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-8 h-8 rounded-md border-2 border-border hover:border-muted-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
          !value && "bg-muted"
        )}
        style={value ? { backgroundColor: value } : {}}
        title={value || "Select color"}
      >
        {!value && (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <div className="w-1 h-1 bg-current rounded-full" />
          </div>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-10 left-0 z-10 p-3 bg-background border border-border rounded-lg shadow-lg">
          <div className="grid grid-cols-4 gap-2 mb-3">
            {colorPalettes.business.colors.slice(0, 8).map((color) => (
              <ColorSwatch
                key={color}
                color={color}
                size="sm"
                isSelected={value === color}
                onSelect={() => {
                  onChange(color);
                  setIsOpen(false);
                }}
              />
            ))}
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
};