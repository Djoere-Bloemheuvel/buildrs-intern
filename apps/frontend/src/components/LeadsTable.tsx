/**
 * @deprecated This component has been replaced by the module-based DatabaseTable.
 * Use modules/database/components/database-table.tsx instead.
 * This file is kept for reference but should not be used in new code.
 */
import { Lead } from '../services/leadsApi';
import { Button } from '@newbuildrs/ui';
import { MoreHorizontal, CheckCircle, XCircle } from 'lucide-react';
import { useState } from 'react';

// Helper function to extract company logo from website URL with fallbacks
function getCompanyLogoUrl(companyWebsite?: string, companyName?: string): string | null {
  if (!companyWebsite && !companyName) return null;
  
  // Clean website URL to get domain
  let domain = companyWebsite;
  if (domain) {
    domain = domain.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  }
  
  // If we have a domain, try Clearbit with domain
  if (domain) {
    return `https://logo.clearbit.com/${domain}`;
  }
  
  // Fallback: try to construct domain from company name
  if (companyName) {
    const cleanName = companyName.toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove special chars except spaces and hyphens
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
    
    return `https://logo.clearbit.com/${cleanName}.com`;
  }
  
  return null;
}

interface LeadsTableProps {
  leads: Lead[];
  loading?: boolean;
  currentPage: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  onResetFilters?: () => void;
  hasActiveFilters?: boolean;
  pageSize: number;
}

function LeadsSkeleton() {
  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="bg-muted/50 border-b border-border">
        <div className="grid grid-cols-8 gap-4 px-6 py-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-4 bg-muted-foreground/20 rounded animate-pulse" />
          ))}
        </div>
      </div>
      
      <div className="divide-y divide-border">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="grid grid-cols-8 gap-4 px-6 py-4">
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 bg-muted-foreground/20 rounded-full animate-pulse" />
              <div className="space-y-2">
                <div className="h-4 w-20 bg-muted-foreground/20 rounded animate-pulse" />
                <div className="h-3 w-16 bg-muted-foreground/20 rounded animate-pulse" />
              </div>
            </div>
            
            {Array.from({ length: 7 }).map((_, j) => (
              <div key={j} className="space-y-2">
                <div className="h-4 w-full bg-muted-foreground/20 rounded animate-pulse" />
                <div className="h-3 w-3/4 bg-muted-foreground/20 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function LeadsEmptyState({ onResetFilters, hasFilters }: { onResetFilters?: () => void; hasFilters?: boolean }) {
  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-12 text-center">
        <div className="flex justify-center mb-4">
          <div className="h-12 w-12 text-muted-foreground/50">
            👥
          </div>
        </div>
        
        <h3 className="text-lg font-medium text-foreground mb-2">
          {hasFilters ? 'Geen leads gevonden' : 'Leads database is leeg'}
        </h3>
        
        <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
          {hasFilters 
            ? 'Probeer de filters aan te passen om meer resultaten te vinden.'
            : 'Er zijn nog geen leads beschikbaar. Voeg eerst leads toe aan het systeem.'
          }
        </p>
        
        {hasFilters && onResetFilters && (
          <Button onClick={onResetFilters} variant="outline">
            Filters resetten
          </Button>
        )}
      </div>
    </div>
  );
}

export function LeadsTable({ 
  leads, 
  loading = false, 
  currentPage, 
  totalPages, 
  total,
  onPageChange,
  onResetFilters,
  hasActiveFilters,
  pageSize
}: LeadsTableProps) {
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());

  const handleSelectLead = (leadId: string, checked: boolean) => {
    const newSelected = new Set(selectedLeads);
    if (checked) {
      newSelected.add(leadId);
    } else {
      newSelected.delete(leadId);
    }
    setSelectedLeads(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedLeads(new Set(leads.map(lead => lead.lead_id)));
    } else {
      setSelectedLeads(new Set());
    }
  };

  const isAllSelected = leads.length > 0 && selectedLeads.size === leads.length;
  const isIndeterminate = selectedLeads.size > 0 && selectedLeads.size < leads.length;

  if (loading) {
    return <LeadsSkeleton />;
  }

  if (leads.length === 0) {
    return <LeadsEmptyState onResetFilters={onResetFilters} hasFilters={hasActiveFilters} />;
  }

  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, total);

  return (
    <div className="bg-background border-b border-border h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <table className="w-full" style={{tableLayout: 'fixed', minWidth: '1400px'}}>
          <thead className="bg-background/95 backdrop-blur-sm border-b border-border sticky top-0 z-20">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider sticky left-0 bg-background/95 backdrop-blur-sm z-10" style={{width: '280px'}}>
                <div className="flex items-center">
                  <div className="relative mr-3">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isIndeterminate;
                      }}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="sr-only peer"
                      id="select-all-checkbox"
                    />
                    <label 
                      htmlFor="select-all-checkbox"
                      className={`w-5 h-5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center ${
                        isAllSelected || isIndeterminate 
                          ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent' 
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <svg 
                        className={`w-3 h-3 text-white transition-all duration-200 ${isAllSelected || isIndeterminate ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}
                        viewBox="0 0 12 12" 
                        fill="currentColor"
                      >
                        {isIndeterminate ? (
                          <rect x="2" y="5.5" width="8" height="1" rx="0.5"/>
                        ) : (
                          <path d="M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z"/>
                        )}
                      </svg>
                    </label>
                  </div>
                  Contactpersoon
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider" style={{width: '320px'}}>
                Functie
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider" style={{width: '300px'}}>
                Bedrijf
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider" style={{width: '100px'}}>
                Grootte
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider" style={{width: '320px'}}>
                Industrie
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider" style={{width: '350px'}}>
                Locatie
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider" style={{width: '120px'}}>
                Geverifieerd
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider" style={{width: '100px'}}>
                Acties
              </th>
            </tr>
          </thead>
          <tbody className="bg-background divide-y divide-border">
            {leads.map((lead) => (
              <tr key={lead.lead_id} className="group hover:bg-muted">
                <td className="px-6 py-4 whitespace-nowrap sticky left-0 bg-background group-hover:bg-muted z-10">
                  <div className="flex items-center">
                    <div className="relative mr-3">
                      <input
                        type="checkbox"
                        checked={selectedLeads.has(lead.lead_id)}
                        onChange={(e) => handleSelectLead(lead.lead_id, e.target.checked)}
                        className="sr-only peer"
                        id={`select-lead-${lead.lead_id}`}
                      />
                      <label 
                        htmlFor={`select-lead-${lead.lead_id}`}
                        className={`w-5 h-5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center ${
                          selectedLeads.has(lead.lead_id)
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent' 
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        }`}
                      >
                        <svg 
                          className={`w-3 h-3 text-white transition-all duration-200 ${selectedLeads.has(lead.lead_id) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}
                          viewBox="0 0 12 12" 
                          fill="currentColor"
                        >
                          <path d="M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z"/>
                        </svg>
                      </label>
                    </div>
                    <div className="flex-shrink-0 h-8 w-8">
                      {getCompanyLogoUrl(lead.company_website_url, lead.company_name) ? (
                        <div className="h-8 w-8 rounded-full bg-white dark:bg-gray-100 flex items-center justify-center overflow-hidden">
                          <img
                            src={getCompanyLogoUrl(lead.company_website_url, lead.company_name)!}
                            alt={`${lead.company_name} logo`}
                            className="h-8 w-8 rounded-full object-cover scale-110"
                            onError={(e) => {
                              // Fallback to initials if logo fails to load
                              const target = e.target as HTMLImageElement;
                              const parent = target.parentElement!;
                              parent.innerHTML = `<span class="text-xs font-medium text-white">${lead.first_name?.[0] || ''}${lead.last_name?.[0] || ''}</span>`;
                              parent.className = "h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center";
                            }}
                          />
                        </div>
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
                          <span className="text-xs font-medium text-white">
                            {lead.first_name?.[0]}{lead.last_name?.[0]}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="ml-3">
                      <div className="text-sm font-medium text-foreground">
                        {lead.full_name || `${lead.first_name} ${lead.last_name}`}
                      </div>
                      {lead.linkedin_url && (
                        <a 
                          href={lead.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:text-blue-800 dark:text-gray-400 dark:hover:text-gray-200 hover:underline"
                        >
                          LinkedIn Profiel
                        </a>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4" style={{maxWidth: '0', overflow: 'hidden'}}>
                  <div className="text-sm text-foreground mb-1 truncate">
                    {lead.job_title || '-'}
                  </div>
                  {lead.function_group && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-800/20 dark:text-blue-300 truncate">
                      {lead.function_group}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4" style={{maxWidth: '0', overflow: 'hidden'}}>
                  <div className="text-sm font-medium text-foreground truncate">
                    {lead.company_name}
                  </div>
                  {lead.company_website_url && (
                    <a 
                      href={lead.company_website_url.startsWith('http') ? lead.company_website_url : `https://${lead.company_website_url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:text-blue-800 dark:text-gray-400 dark:hover:text-gray-200 hover:underline block truncate"
                    >
                      {lead.company_website_url.replace(/^https?:\/\//, '')}
                    </a>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-foreground" style={{maxWidth: '0', overflow: 'hidden'}}>
                  <span className="truncate block">
                    {lead.company?.size !== undefined && lead.company.size !== null ? lead.company.size : '-'}
                  </span>
                </td>
                <td className="px-6 py-4" style={{maxWidth: '0', overflow: 'hidden'}}>
                  <div className="text-sm text-foreground mb-1 truncate">
                    {lead.company_industry || '-'}
                  </div>
                  {lead.company_sub_industry && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-800/20 dark:text-blue-300 truncate">
                      {lead.company_sub_industry}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-foreground" style={{maxWidth: '0', overflow: 'hidden'}}>
                  <span className="truncate block">
                    {lead.company_state && lead.company_location 
                      ? `${lead.company_state}, ${lead.company_location}`
                      : lead.company_location || lead.company_state || '-'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {lead.verified ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                    <span className="ml-2 text-sm text-foreground">
                      {lead.verified ? 'Ja' : 'Nee'}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {totalPages > 1 && (
        <div className="bg-background px-6 py-2 flex items-center justify-between border-t border-border flex-shrink-0">
          <div className="flex-1 flex justify-between sm:hidden">
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="relative inline-flex items-center px-4 py-2 border border-border text-sm font-medium rounded-md text-foreground bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Vorige
            </button>
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="ml-3 relative inline-flex items-center px-4 py-2 border border-border text-sm font-medium rounded-md text-foreground bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Volgende
            </button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Toont <span className="font-medium text-foreground">{startIndex}</span>-<span className="font-medium text-foreground">{endIndex}</span> van{' '}
                <span className="font-medium text-foreground">{total.toLocaleString()}</span> leads
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                <button
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-border bg-background text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Vorige</span>
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
                
                {(() => {
                  const pages = [];
                  const maxVisible = 5;
                  let startPage = Math.max(1, currentPage - 2);
                  let endPage = Math.min(totalPages, currentPage + 2);
                  
                  if (endPage - startPage + 1 < maxVisible) {
                    if (startPage === 1) {
                      endPage = Math.min(totalPages, startPage + maxVisible - 1);
                    } else if (endPage === totalPages) {
                      startPage = Math.max(1, endPage - maxVisible + 1);
                    }
                  }
                  
                  if (startPage > 1) {
                    pages.push(
                      <button
                        key={1}
                        onClick={() => onPageChange(1)}
                        className="relative inline-flex items-center px-4 py-2 border text-sm font-medium bg-background border-border text-muted-foreground hover:bg-muted"
                      >
                        1
                      </button>
                    );
                    if (startPage > 2) {
                      pages.push(
                        <span key="ellipsis1" className="relative inline-flex items-center px-4 py-2 border border-border bg-background text-sm text-muted-foreground">
                          ...
                        </span>
                      );
                    }
                  }
                  
                  for (let page = startPage; page <= endPage; page++) {
                    pages.push(
                      <button
                        key={page}
                        onClick={() => onPageChange(page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          page === currentPage
                            ? 'z-10 bg-primary text-primary-foreground border-primary'
                            : 'bg-background border-border text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  }
                  
                  if (endPage < totalPages) {
                    if (endPage < totalPages - 1) {
                      pages.push(
                        <span key="ellipsis2" className="relative inline-flex items-center px-4 py-2 border border-border bg-background text-sm text-muted-foreground">
                          ...
                        </span>
                      );
                    }
                    pages.push(
                      <button
                        key={totalPages}
                        onClick={() => onPageChange(totalPages)}
                        className="relative inline-flex items-center px-4 py-2 border text-sm font-medium bg-background border-border text-muted-foreground hover:bg-muted"
                      >
                        {totalPages}
                      </button>
                    );
                  }
                  
                  return pages;
                })()}
                
                <button
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-border bg-background text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Volgende</span>
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}