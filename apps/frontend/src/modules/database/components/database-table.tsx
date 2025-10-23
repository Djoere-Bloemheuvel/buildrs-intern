import { DatabaseContact } from '../types';
import { TableSkeleton } from './table-skeleton';
import { EmptyState } from './empty-state';
import { Button } from '@newbuildrs/ui';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

interface DatabaseTableProps {
  contacts: DatabaseContact[];
  loading?: boolean;
  currentPage: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  totalContacts?: number;
  // Controlled selection props
  selectedIds: string[];
  onToggle: (id: string, checked: boolean) => void;
  onToggleAll: (idsOnPage: string[], checked: boolean) => void;
}

// Helper function to extract company logo from website URL
function getCompanyLogoUrl(companyDomain?: string, companyName?: string): string | null {
  if (!companyDomain && !companyName) return null;
  
  // Try to extract domain from full URL
  let domain = companyDomain;
  if (domain) {
    // Remove protocol and www
    domain = domain.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    // Use Clearbit Logo API for company logos
    return `https://logo.clearbit.com/${domain}`;
  }
  
  return null;
}

export function DatabaseTable({ 
  contacts, 
  loading = false, 
  currentPage, 
  totalPages, 
  total,
  onPageChange,
  onResetFilters,
  hasActiveFilters,
  totalContacts,
  selectedIds,
  onToggle,
  onToggleAll
}: DatabaseTableProps) {
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  const handleSelectContact = (contactId: string, checked: boolean) => {
    onToggle(contactId, checked);
  };

  const handleSelectAll = (checked: boolean) => {
    const idsOnPage = contacts.map(contact => contact.id);
    onToggleAll(idsOnPage, checked);
  };

  // Calculate page-level selection state
  const pageIds = contacts.map(contact => contact.id);
  const selectedOnPage = pageIds.filter(id => selectedIds.includes(id));
  const isAllSelected = contacts.length > 0 && selectedOnPage.length === contacts.length;
  const isIndeterminate = selectedOnPage.length > 0 && selectedOnPage.length < contacts.length;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);
  if (loading) {
    return <TableSkeleton />;
  }

  if (contacts.length === 0) {
    return <EmptyState onResetFilters={onResetFilters} hasFilters={hasActiveFilters} totalContacts={totalContacts} />;
  }

  const startIndex = (currentPage - 1) * 25 + 1;
  const endIndex = Math.min(currentPage * 25, total);

  return (
    <div className="bg-background border-b border-border h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <table className="w-full">
          <thead className="bg-background/95 backdrop-blur-sm border-b border-border sticky top-0 z-20">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider sticky left-0 bg-background/95 backdrop-blur-sm z-20" style={{width: '280px'}}>
                <div className="flex items-center">
                  <div className="relative mr-3">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={selectAllCheckboxRef}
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
                  Lead
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Functie
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Bedrijf
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider" style={{minWidth: '180px'}}>
                Industrie
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Marktsegment
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Business Model
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Aantal medewerkers
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Locatie
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Geverifieerd
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Actie
              </th>
            </tr>
          </thead>
          <tbody className="bg-background divide-y divide-border">
            {contacts.map((contact) => (
              <tr key={contact.id} className="group hover:bg-muted">
                <td className="px-6 py-4 whitespace-nowrap sticky left-0 bg-background group-hover:bg-muted z-10">
                  <div className="flex items-center">
                    <div className="relative mr-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(contact.id)}
                        onChange={(e) => handleSelectContact(contact.id, e.target.checked)}
                        className="sr-only peer"
                        id={`select-contact-${contact.id}`}
                      />
                      <label 
                        htmlFor={`select-contact-${contact.id}`}
                        className={`w-5 h-5 rounded-full border-2 transition-all duration-300 ease-out hover:scale-110 hover:shadow-lg cursor-pointer flex items-center justify-center ${
                          selectedIds.includes(contact.id)
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-transparent' 
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        }`}
                      >
                        <svg 
                          className={`w-3 h-3 text-white transition-all duration-200 ${selectedIds.includes(contact.id) ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}
                          viewBox="0 0 12 12" 
                          fill="currentColor"
                        >
                          <path d="M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z"/>
                        </svg>
                      </label>
                    </div>
                    <div className="flex-shrink-0 h-8 w-8 relative">
                      {getCompanyLogoUrl(contact.companyDomain, contact.companyName) ? (
                        <img
                          className="h-8 w-8 object-cover rounded-full border-2 border-black"
                          src={getCompanyLogoUrl(contact.companyDomain, contact.companyName)!}
                          alt={`${contact.companyName} logo`}
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            const parent = target.parentElement as HTMLElement;
                            if (parent) {
                              parent.innerHTML = `
                                <div class="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center border-2 border-black">
                                  <span class="text-xs font-medium text-white">
                                    ${contact.firstName?.[0] || ''}${contact.lastName?.[0] || ''}
                                  </span>
                                </div>
                              `;
                            }
                          }}
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center border-2 border-black">
                          <span className="text-xs font-medium text-white">
                            {contact.firstName?.[0]}{contact.lastName?.[0]}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="ml-3">
                      <div className="text-sm font-medium text-foreground">
                        {contact.firstName} {contact.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                        </svg>
                        LinkedIn bij contact
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-foreground mb-1">
                    {contact.jobTitle || '-'}
                  </div>
                  {contact.functionGroup && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-800/20 dark:text-blue-300">
                      {contact.functionGroup}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-foreground">
                    {contact.companyName}
                  </div>
                  {contact.companyDomain && (
                    <a
                      href={contact.companyDomain.startsWith('http') ? contact.companyDomain : `https://${contact.companyDomain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:underline"
                    >
                      {contact.companyDomain}
                    </a>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-foreground mb-1">
                    {contact.industry || '-'}
                  </div>
                  {contact.subIndustry && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800/20 dark:text-green-300">
                      {contact.subIndustry}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {contact.marketSegment ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-800/20 dark:text-blue-300">
                      {contact.marketSegment}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {contact.businessModel ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-800/20 dark:text-purple-300">
                      {contact.businessModel}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                  {contact.companySize ? `${contact.companySize.toLocaleString()}` : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-foreground">
                    {(() => {
                      const locationParts = [];
                      if (contact.city) locationParts.push(contact.city);
                      if (contact.state) locationParts.push(contact.state);
                      if (contact.location && !locationParts.includes(contact.location)) {
                        locationParts.push(contact.location);
                      }
                      return locationParts.length > 0 ? locationParts.join(', ') : '-';
                    })()}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {contact.verified ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800/20 dark:text-green-300">
                      Geverifieerd
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800/20 dark:text-gray-300">
                      Niet geverifieerd
                    </span>
                  )}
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
                <span className="font-medium text-foreground">{total.toLocaleString()}</span> resultaten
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
                  
                  // Adjust if we're at the beginning or end
                  if (endPage - startPage + 1 < maxVisible) {
                    if (startPage === 1) {
                      endPage = Math.min(totalPages, startPage + maxVisible - 1);
                    } else if (endPage === totalPages) {
                      startPage = Math.max(1, endPage - maxVisible + 1);
                    }
                  }
                  
                  // Add first page and ellipsis if needed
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
                  
                  // Add visible pages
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
                  
                  // Add last page and ellipsis if needed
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