import { Mail, Plus } from 'lucide-react';
import { Button } from '@newbuildrs/ui';
import { EmptyStateProps } from '../types';

export function EmptyState({ onNewCampaign }: EmptyStateProps) {
  return (
    <div className="bg-background border border-border rounded-lg p-12 text-center">
      <div className="text-muted-foreground mb-4">
        <svg className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
        <p className="text-base font-medium">Geen campagnes gevonden</p>
      </div>
    </div>
  );
}