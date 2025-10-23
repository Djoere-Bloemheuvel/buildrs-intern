import { useEffect, useCallback } from 'react';
import { logger } from '@newbuildrs/utils';

export interface EnterNavigationOptions {
  /** Current step/page in the modal */
  currentStep: number;
  /** Total number of steps */
  totalSteps: number;
  /** Function to advance to next step */
  onNext: () => void;
  /** Function to submit/finish the modal */
  onSubmit: () => void;
  /** Function to check if current step can proceed */
  canProceed: boolean;
  /** Whether the modal is currently loading */
  isLoading?: boolean;
  /** Whether the modal is open (to enable/disable listener) */
  isOpen: boolean;
}

/**
 * Hook that provides Enter key navigation for multi-step modals
 * - Enter advances to next step when possible
 * - Enter submits on final step when form is valid
 * - Handles loading states and validation
 */
export const useEnterNavigation = ({
  currentStep,
  totalSteps,
  onNext,
  onSubmit,
  canProceed,
  isLoading = false,
  isOpen
}: EnterNavigationOptions) => {

  const handleEnterKey = useCallback((event: KeyboardEvent) => {
    // Only handle if modal is open, not loading, and can proceed
    if (!isOpen || isLoading || !canProceed) return;
    
    // Only handle Enter key
    if (event.key !== 'Enter') return;
    
    // Don't interfere with form inputs that have their own Enter behavior
    const target = event.target as HTMLElement;
    if (target.tagName === 'TEXTAREA') return;
    if (target.tagName === 'INPUT' && target.getAttribute('type') === 'text') {
      // For text inputs, only proceed if they're not in a combobox/dropdown
      const isCombobox = target.getAttribute('role') === 'combobox' || 
                          target.classList.contains('combobox') ||
                          target.closest('[role="combobox"]');
      if (isCombobox) return;
    }
    
    // Prevent default form submission
    event.preventDefault();
    event.stopPropagation();
    
    // Handle navigation
    if (currentStep < totalSteps) {
      logger.debug(`🔥 Enter key: Advancing from step ${currentStep} to ${currentStep + 1}`);
      onNext();
    } else {
      logger.debug(`🔥 Enter key: Submitting on final step ${currentStep}`);
      onSubmit();
    }
  }, [currentStep, totalSteps, onNext, onSubmit, canProceed, isLoading, isOpen]);

  // Add/remove keyboard listener based on modal state
  useEffect(() => {
    if (!isOpen) return;
    
    logger.debug(`🎹 Enter navigation enabled for step ${currentStep}/${totalSteps}, canProceed: ${canProceed}`);
    
    document.addEventListener('keydown', handleEnterKey);
    
    return () => {
      document.removeEventListener('keydown', handleEnterKey);
    };
  }, [handleEnterKey, isOpen]);

  return {
    // Return debug info for development
    debug: {
      currentStep,
      totalSteps,
      canProceed,
      isLoading,
      isOpen,
      isListening: isOpen
    }
  };
};