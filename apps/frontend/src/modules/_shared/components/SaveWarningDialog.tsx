import React from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Button
} from '@newbuildrs/ui';

interface SaveWarningDialogProps {
  isOpen: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
  title?: string;
  description?: string;
  isSaving?: boolean;
}

export const SaveWarningDialog: React.FC<SaveWarningDialogProps> = ({
  isOpen,
  onSave,
  onDiscard,
  onCancel,
  title = "Niet-opgeslagen wijzigingen",
  description = "Je hebt wijzigingen gemaakt die nog niet zijn opgeslagen. Wil je deze wijzigingen opslaan voordat je sluit?",
  isSaving = false
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={() => onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <AlertTriangle className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">
                {title}
              </DialogTitle>
              <DialogDescription className="mt-2 text-sm text-muted-foreground">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex justify-end space-x-3 mt-6">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isSaving}
            className="px-4 py-2"
          >
            Annuleren
          </Button>
          
          <Button
            variant="outline"
            onClick={onDiscard}
            disabled={isSaving}
            className="px-4 py-2 text-destructive hover:text-destructive border-destructive/20 hover:border-destructive/30"
          >
            Niet opslaan
          </Button>
          
          <Button
            onClick={onSave}
            disabled={isSaving}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Opslaan...
              </>
            ) : (
              'Opslaan'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};