import * as React from "react"
import { Search, Check, ChevronDown, Loader2, Plus } from "lucide-react"
import { cn } from "../lib/utils"
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandLoading,
} from "./combobox"

// Types
interface AsyncComboboxItem {
  value: string
  label: string
  icon?: React.ReactNode
}

interface AsyncComboboxProps {
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  disabled?: boolean
  className?: string
  
  // Async data handling
  items: AsyncComboboxItem[]
  loading?: boolean
  onSearch?: (query: string) => void
  searchQuery?: string
  
  // Quick add functionality
  onCreateNew?: (query: string) => void
  createNewLabel?: (query: string) => string
  
  // Min characters before search
  minSearchLength?: number
  
  // Loading skeleton and states
  showLoadingSkeleton?: boolean
}

export const AsyncCombobox = React.forwardRef<HTMLDivElement, AsyncComboboxProps>(
  ({
    value,
    onValueChange,
    placeholder = "Select...",
    searchPlaceholder = "Search...",
    emptyMessage = "No results found",
    disabled,
    className,
    items,
    loading,
    onSearch,
    searchQuery = "",
    onCreateNew,
    createNewLabel,
    minSearchLength = 1, // Reduced to 1 for instant search
    showLoadingSkeleton = true,
  }, ref) => {
    const [open, setOpen] = React.useState(false)
    const [internalSearch, setInternalSearch] = React.useState("")
    const searchTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const inputRef = React.useRef<HTMLInputElement>(null)
    
    // Use internal search if onSearch is not provided
    const currentSearch = onSearch ? searchQuery : internalSearch
    
    // Immediate search handling - debouncing is handled by the hook
    const handleSearchChange = React.useCallback((search: string) => {
      if (onSearch) {
        // Allow empty searches to clear results, only require minSearchLength for actual searches
        if (search.length === 0 || search.length >= minSearchLength) {
          onSearch(search)
        }
      } else {
        setInternalSearch(search)
      }
    }, [onSearch, minSearchLength])
    
    // Focus management and cleanup
    React.useEffect(() => {
      if (open && inputRef.current) {
        // Focus the input when dropdown opens - immediate focus
        inputRef.current.focus()
      }
    }, [open])
    
    // Cleanup on unmount (searchTimeoutRef no longer used but keeping ref for potential future use)
    React.useEffect(() => {
      return () => {
        if (searchTimeoutRef.current) {
          clearTimeout(searchTimeoutRef.current)
        }
      }
    }, [])
    
    // Find selected item for display
    const selectedItem = items.find(item => item.value === value)
    
    // Filter items when using internal search
    const filteredItems = React.useMemo(() => {
      if (onSearch) return items // Server-side filtering
      
      if (!internalSearch || internalSearch.length < minSearchLength) {
        return items
      }
      
      return items.filter(item =>
        item.label.toLowerCase().includes(internalSearch.toLowerCase())
      )
    }, [items, internalSearch, onSearch, minSearchLength])
    
    const showCreateNew = onCreateNew && 
      currentSearch.length >= minSearchLength && 
      !filteredItems.some(item => item.label.toLowerCase() === currentSearch.toLowerCase())
    
    const handleSelect = (selectedValue: string) => {
      if (selectedValue === "__create_new__") {
        onCreateNew?.(currentSearch)
      } else {
        onValueChange?.(selectedValue)
      }
      setOpen(false)
    }
    
    // Enhanced keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
      } else if (e.key === "ArrowDown" && !open) {
        e.preventDefault()
        setOpen(true)
      } else if (e.key === "Enter" && !open) {
        e.preventDefault()
        setOpen(true)
      }
    }
    
    // Handle Command-level keyboard events
    const handleCommandKeyDown = (e: React.KeyboardEvent) => {
      // Handle Enter key to select first item if available
      if (e.key === "Enter" && filteredItems.length > 0) {
        e.preventDefault()
        e.stopPropagation()
        
        // Select first item or create new if showing create option
        if (showCreateNew) {
          handleSelect("__create_new__")
        } else if (filteredItems.length > 0 && filteredItems[0]) {
          handleSelect(filteredItems[0].value)
        }
      }
    }
    
    return (
      <div ref={ref} className={cn("relative", className)}>
        {/* Trigger Button */}
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          disabled={disabled}
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          onClick={() => !disabled && setOpen(!open)}
          onKeyDown={handleKeyDown}
        >
          <span className={cn("flex items-center gap-2 truncate", !selectedItem && "text-muted-foreground")}>
            {selectedItem?.icon}
            {selectedItem?.label || placeholder}
          </span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </button>

        {/* Dropdown Content */}
        {open && (
          <div className="absolute z-50 mt-1 max-h-[300px] min-w-[200px] w-full overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md">
            <Command 
              shouldFilter={false}
              onKeyDown={handleCommandKeyDown}
              loop={false}
              disablePointerSelection={false}
            >
              <div className="flex items-center border-b px-3" cmdk-input-wrapper="">
                <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                <input
                  ref={inputRef}
                  className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder={searchPlaceholder}
                  value={currentSearch}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    // Handle Enter key directly on input to ensure proper selection
                    if (e.key === "Enter" && filteredItems.length > 0) {
                      e.preventDefault()
                      e.stopPropagation()
                      
                      // Select first item or create new if showing create option
                      const selectedValue = showCreateNew ? "__create_new__" : (filteredItems[0]?.value || "")
                      handleSelect(selectedValue)
                    }
                  }}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
              </div>
              <CommandList>
                {loading && showLoadingSkeleton && (
                  <CommandLoading>
                    <div className="flex items-center justify-center gap-2 py-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">Zoeken...</span>
                    </div>
                  </CommandLoading>
                )}

                {loading && showLoadingSkeleton && (
                  <CommandGroup>
                    {/* Loading skeleton items */}
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center space-x-2 px-2 py-1.5">
                        <div className="h-4 w-4 bg-muted animate-pulse rounded" />
                        <div className="h-4 flex-1 bg-muted animate-pulse rounded" />
                      </div>
                    ))}
                  </CommandGroup>
                )}
                
                {!loading && (
                  <CommandGroup>
                    {/* Create New Option */}
                    {showCreateNew && (
                      <CommandItem
                        value="__create_new__"
                        onSelect={handleSelect}
                        className="text-primary"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        {createNewLabel?.(currentSearch) || `Add "${currentSearch}"`}
                      </CommandItem>
                    )}
                    
                    {/* Items */}
                    {filteredItems.map((item) => (
                      <CommandItem
                        key={item.value}
                        value={item.value}
                        onSelect={handleSelect}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            value === item.value ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <span className="flex items-center gap-2">
                          {item.icon}
                          {item.label}
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                
                {!loading && filteredItems.length === 0 && !showCreateNew && (
                  <CommandEmpty>
                    <div className="text-center py-4">
                      <p className="text-sm text-muted-foreground">{emptyMessage}</p>
                      {currentSearch.length < minSearchLength && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Type at least {minSearchLength} characters to search
                        </p>
                      )}
                    </div>
                  </CommandEmpty>
                )}
              </CommandList>
            </Command>
          </div>
        )}
      </div>
    )
  }
)
AsyncCombobox.displayName = "AsyncCombobox"

// Hook for debounced search
export const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = React.useState<T>(value)

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}