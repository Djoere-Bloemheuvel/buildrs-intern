import { LeadEngineTabsProps, LeadEngineTab } from '../types';
import { BarChart3, Mail, Users, Settings, Sparkles } from 'lucide-react';

const tabs: Array<{ key: LeadEngineTab; label: string }> = [
  {
    key: 'campaigns',
    label: 'Campagnes'
  },
  {
    key: 'analytics',
    label: 'Analytics'
  },
  {
    key: 'smart-assign',
    label: 'Smart Assign'
  },
  {
    key: 'settings',
    label: 'Instellingen'
  }
];

export function LeadEngineTabs({ currentTab, onTabChange }: LeadEngineTabsProps) {
  return (
    <div className="bg-background border-b border-border">
      <div className="px-6 py-3">
        <nav className="flex items-center gap-1">
          {tabs.map((tab) => {
            const isActive = currentTab === tab.key;
            
            return (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`px-4 py-2 rounded-full font-medium text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}