/**
 * Lead Reservation Service
 * 
 * Prevents duplicate conversions by temporarily reserving leads
 * for 10 minutes during n8n processing.
 */

interface ReservedLead {
  id: string;
  reservedAt: number; // timestamp
  clientId: string;
}

const RESERVATION_KEY = 'buildrs_reserved_leads';
const RESERVATION_DURATION = 10 * 60 * 1000; // 10 minutes

/**
 * Reserve leads to prevent duplicate conversions
 */
export function reserveLeads(leadIds: string[], clientId: string): void {
  const now = Date.now();
  const existing = getReservedLeads();
  
  // Add new reservations
  const newReservations: ReservedLead[] = leadIds.map(id => ({
    id,
    reservedAt: now,
    clientId
  }));
  
  // Combine with existing (filter out expired ones)
  const allReservations = [...existing, ...newReservations];
  
  localStorage.setItem(RESERVATION_KEY, JSON.stringify(allReservations));
  
  console.log('🔒 Reserved leads:', { 
    count: leadIds.length, 
    ids: leadIds,
    clientId,
    expiresAt: new Date(now + RESERVATION_DURATION).toLocaleTimeString()
  });
}

/**
 * Get currently reserved leads (auto-cleans expired ones)
 */
export function getReservedLeads(): ReservedLead[] {
  try {
    const stored = localStorage.getItem(RESERVATION_KEY);
    if (!stored) return [];
    
    const reservations: ReservedLead[] = JSON.parse(stored);
    const now = Date.now();
    
    // Filter out expired reservations
    const active = reservations.filter(r => 
      (now - r.reservedAt) < RESERVATION_DURATION
    );
    
    // Update storage if we removed any
    if (active.length !== reservations.length) {
      localStorage.setItem(RESERVATION_KEY, JSON.stringify(active));
      console.log('🧹 Cleaned up expired reservations:', {
        removed: reservations.length - active.length,
        remaining: active.length
      });
    }
    
    return active;
    
  } catch (error) {
    console.error('Error reading reserved leads:', error);
    return [];
  }
}

/**
 * Get reserved lead IDs for a specific client
 */
export function getReservedLeadIds(clientId: string): string[] {
  return getReservedLeads()
    .filter(r => r.clientId === clientId)
    .map(r => r.id);
}

/**
 * Check if a lead is currently reserved
 */
export function isLeadReserved(leadId: string, clientId: string): boolean {
  return getReservedLeadIds(clientId).includes(leadId);
}

/**
 * Release specific leads (when conversion confirmed successful)
 */
export function releaseLeads(leadIds: string[], clientId: string): void {
  const existing = getReservedLeads();
  const remaining = existing.filter(r => 
    !(leadIds.includes(r.id) && r.clientId === clientId)
  );
  
  localStorage.setItem(RESERVATION_KEY, JSON.stringify(remaining));
  
  console.log('🔓 Released leads:', { 
    count: leadIds.length, 
    ids: leadIds,
    clientId
  });
}

/**
 * Clear all reservations (for debugging)
 */
export function clearAllReservations(): void {
  localStorage.removeItem(RESERVATION_KEY);
  console.log('🧹 Cleared all lead reservations');
}

/**
 * Get reservation info for debugging
 */
export function getReservationInfo() {
  const reserved = getReservedLeads();
  const now = Date.now();
  
  return {
    total: reserved.length,
    byClient: reserved.reduce((acc, r) => {
      acc[r.clientId] = (acc[r.clientId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
    expiring: reserved.map(r => ({
      id: r.id,
      clientId: r.clientId,
      minutesLeft: Math.round((RESERVATION_DURATION - (now - r.reservedAt)) / 60000)
    }))
  };
}