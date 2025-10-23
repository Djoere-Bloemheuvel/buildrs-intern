import { useEffect, useCallback } from 'react';
/**
 * Custom hook for keyboard navigation in automations interface
 *
 * Keyboard shortcuts:
 * - N: New automation
 * - /: Focus search
 * - Escape: Clear search/selection
 * - Cmd/Ctrl + K: Command palette (future)
 * - Cmd/Ctrl + A: Select all (when not in input)
 * - Delete: Delete selected (when items selected)
 * - Space: Toggle selected items
 */
export const useAutomationKeyboard = ({ enabled, onCreateNew, onFocusSearch, onOpenCommandPalette, onBulkAction, selectedCount = 0, isSearchFocused = false, }) => {
    const handleKeyDown = useCallback((event) => {
        if (!enabled)
            return;
        // Don't interfere when user is typing in inputs or textareas
        const target = event.target;
        const isInInput = target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable ||
            target.closest('[role="combobox"]') ||
            target.closest('select');
        // Handle global shortcuts that work even in inputs
        if (event.key === 'Escape') {
            if (isSearchFocused) {
                // Clear search and blur
                const searchInput = document.querySelector('input[placeholder*="Zoek"]');
                if (searchInput) {
                    searchInput.value = '';
                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    searchInput.blur();
                }
            }
            return;
        }
        // Handle shortcuts that should work when not in input fields
        if (!isInInput) {
            switch (event.key.toLowerCase()) {
                case 'n':
                    event.preventDefault();
                    onCreateNew();
                    break;
                case '/':
                    event.preventDefault();
                    onFocusSearch();
                    break;
                case 'k':
                    if ((event.metaKey || event.ctrlKey) && onOpenCommandPalette) {
                        event.preventDefault();
                        onOpenCommandPalette();
                    }
                    break;
                case 'a':
                    if (event.metaKey || event.ctrlKey) {
                        // Only prevent default if we're not in an input
                        event.preventDefault();
                        // TODO: Implement select all functionality
                    }
                    break;
                case 'delete':
                case 'backspace':
                    if (selectedCount > 0 && onBulkAction) {
                        event.preventDefault();
                        onBulkAction('delete');
                    }
                    break;
                case ' ':
                    if (selectedCount > 0 && onBulkAction) {
                        event.preventDefault();
                        // Space could toggle status of selected items
                        onBulkAction('toggle');
                    }
                    break;
                case 'enter':
                    if (selectedCount > 0) {
                        // Enter could open edit modal for single selection
                        // or run selected automations
                        event.preventDefault();
                        onBulkAction?.(selectedCount === 1 ? 'edit' : 'run');
                    }
                    break;
            }
        }
        // Handle shortcuts with modifiers
        if (event.metaKey || event.ctrlKey) {
            switch (event.key.toLowerCase()) {
                case 'r':
                    if (selectedCount > 0 && onBulkAction) {
                        event.preventDefault();
                        onBulkAction('run');
                    }
                    break;
                case 'p':
                    if (selectedCount > 0 && onBulkAction) {
                        event.preventDefault();
                        onBulkAction('toggle'); // Pause/unpause
                    }
                    break;
                case 'd':
                    if (selectedCount > 0 && onBulkAction) {
                        event.preventDefault();
                        onBulkAction('duplicate');
                    }
                    break;
            }
        }
    }, [
        enabled,
        onCreateNew,
        onFocusSearch,
        onOpenCommandPalette,
        onBulkAction,
        selectedCount,
        isSearchFocused,
    ]);
    // Add/remove keyboard listener
    useEffect(() => {
        if (!enabled)
            return;
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleKeyDown, enabled]);
    // Helper function to show keyboard shortcuts
    const getShortcuts = () => [
        { key: 'N', description: 'Nieuwe automatisering' },
        { key: '/', description: 'Zoeken' },
        { key: 'Esc', description: 'Wis selectie/zoeken' },
        { key: '⌘K', description: 'Opdrachten (binnenkort)', disabled: !onOpenCommandPalette },
        { key: 'Del', description: 'Verwijder geselecteerd', disabled: selectedCount === 0 },
        { key: '⌘R', description: 'Start geselecteerd', disabled: selectedCount === 0 },
        { key: '⌘P', description: 'Pauzeer/activeer', disabled: selectedCount === 0 },
        { key: '⌘D', description: 'Dupliceer geselecteerd', disabled: selectedCount === 0 },
    ].filter(shortcut => !shortcut.disabled);
    return {
        shortcuts: getShortcuts(),
        isEnabled: enabled,
    };
};
/**
 * Hook for table row keyboard navigation
 * Handles arrow keys, Enter, Space for table rows
 */
export const useTableKeyboardNavigation = ({ enabled, totalRows, currentRow, onRowChange, onRowAction, onRowToggle, }) => {
    const handleTableKeyDown = useCallback((event) => {
        if (!enabled)
            return;
        // Only handle when table or table row is focused
        const target = event.target;
        const isInTable = target.closest('table') || target.closest('[role="table"]');
        if (!isInTable)
            return;
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                if (currentRow < totalRows - 1) {
                    onRowChange(currentRow + 1);
                }
                break;
            case 'ArrowUp':
                event.preventDefault();
                if (currentRow > 0) {
                    onRowChange(currentRow - 1);
                }
                break;
            case 'Home':
                event.preventDefault();
                onRowChange(0);
                break;
            case 'End':
                event.preventDefault();
                onRowChange(totalRows - 1);
                break;
            case 'Enter':
                event.preventDefault();
                onRowAction?.('edit', currentRow);
                break;
            case ' ':
                event.preventDefault();
                if (event.shiftKey) {
                    // Shift+Space = toggle selection
                    onRowToggle?.(currentRow);
                }
                else {
                    // Space = toggle automation status
                    onRowAction?.('toggle', currentRow);
                }
                break;
            case 'Delete':
            case 'Backspace':
                event.preventDefault();
                onRowAction?.('delete', currentRow);
                break;
        }
    }, [enabled, totalRows, currentRow, onRowChange, onRowAction, onRowToggle]);
    useEffect(() => {
        if (!enabled)
            return;
        document.addEventListener('keydown', handleTableKeyDown);
        return () => {
            document.removeEventListener('keydown', handleTableKeyDown);
        };
    }, [handleTableKeyDown, enabled]);
    return {
        currentRow,
        totalRows,
    };
};
