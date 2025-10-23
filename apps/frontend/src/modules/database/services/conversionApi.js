/**
 * Conversion API Service
 *
 * Handles lead to contact conversion via n8n webhook integration.
 * Extracted from DirectConversionModal for reuse in bulk actions.
 */
import { supabase } from '../../../services/supabase';
import { logger } from '@newbuildrs/utils';
/**
 * Process leads conversion via n8n webhook - sends ALL leads in 1 bulk call
 */
async function processLeadsConversion(leadsToConvert, clientId) {
    const webhookUrl = 'https://buildrs.app.n8n.cloud/webhook/68cf2609-ce1f-4812-9879-d0287c5d43c1';
    logger.debug('🚀 Starting bulk conversion for', leadsToConvert.length, 'leads');
    // Prepareer alle leads voor 1 webhook call
    const leadsPayload = leadsToConvert.map(lead => ({
        lead_id: lead.lead_id || lead.contact_id,
        company_id: lead.company_id,
        client_id: clientId,
        first_name: lead.first_name,
        last_name: lead.last_name,
        email: lead.email,
        company_name: lead.company_name,
        job_title: lead.job_title
    }));
    try {
        // Stuur alle leads in 1 webhook call
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                leads: leadsPayload, // Array van alle leads
                bulk_count: leadsToConvert.length,
                client_id: clientId
            })
        });
        if (!response.ok) {
            throw new Error(`Webhook failed: ${response.status} ${response.statusText}`);
        }
        logger.debug('✅ Bulk conversion successful for', leadsToConvert.length, 'leads');
        return {
            success: true,
            count: leadsToConvert.length,
        };
    }
    catch (webhookError) {
        logger.error('❌ Bulk webhook error:', webhookError);
        // Log specific webhook error details for debugging
        if (webhookError instanceof Error) {
            logger.error('Bulk webhook error details:', {
                name: webhookError.name,
                message: webhookError.message,
                leadCount: leadsToConvert.length,
                clientId: clientId
            });
        }
        return {
            success: false,
            count: 0,
            error: `Bulk conversie mislukt: ${webhookError instanceof Error ? webhookError.message : 'Unknown error'}`
        };
    }
}
/**
 * Convert selected contacts/leads to leads via n8n webhook
 * Supports both contact_id and lead_id arrays
 */
export async function convertLeads(ids, clientId) {
    logger.debug('🔄 convertLeads() called', {
        idsLength: ids.length,
        clientId: clientId,
        clientIdType: typeof clientId,
        firstId: ids[0]
    });
    if (!ids.length) {
        return { success: false, count: 0, error: 'No contacts/leads selected' };
    }
    if (!clientId) {
        logger.error('❌ convertLeads called without clientId');
        return { success: false, count: 0, error: 'No active client found' };
    }
    try {
        logger.debug('🔍 Fetching selected leads using available_leads_list RPC', {
            ids,
            clientId,
            idsCount: ids.length,
            firstId: ids[0]
        });
        // Use available_leads_list RPC to get leads data
        // Get a large enough page to capture all selected leads
        const { data: allLeads, error } = await supabase.rpc('available_leads_list', {
            target_client_id: clientId,
            page: 1,
            page_size: 1000 // Large enough to get all available leads
        });
        logger.debug('📊 available_leads_list RPC result:', {
            data: allLeads,
            error,
            ids,
            allLeadsCount: allLeads?.length,
            errorCode: error?.code,
            errorMessage: error?.message
        });
        // Filter the results to only include selected IDs
        const selectedLeads = allLeads?.filter(lead => ids.includes(lead.contact_id || lead.lead_id)) || [];
        if (error) {
            logger.error('❌ Error fetching selected leads:', {
                error,
                code: error.code,
                message: error.message,
                details: error.details,
                hint: error.hint,
                ids
            });
            // Handle specific RLS errors
            if (error.code === 'PGRST116' || error.message?.includes('row-level security')) {
                return {
                    success: false,
                    count: 0,
                    error: 'Geen toegang tot leads data. Controleer of je bent ingelogd en een actieve client hebt.'
                };
            }
            // Handle table/view not found
            if (error.code === '42P01' || error.message?.includes('relation') && error.message?.includes('does not exist')) {
                logger.error('❌ available_leads view does not exist - this is a critical database issue');
                return {
                    success: false,
                    count: 0,
                    error: 'Available leads view is niet beschikbaar. Neem contact op met support.'
                };
            }
            throw error;
        }
        if (!selectedLeads || selectedLeads.length === 0) {
            logger.warn('⚠️ No leads found for selected IDs', { ids, allLeadsCount: allLeads?.length });
            return { success: false, count: 0, error: 'Geen leads gevonden voor geselecteerde items' };
        }
        logger.debug('✅ Found selected leads:', {
            selectedCount: selectedLeads.length,
            requestedIds: ids.length,
            foundLeads: selectedLeads.map(l => ({ id: l.contact_id || l.lead_id, name: l.first_name }))
        });
        const leadsToConvert = selectedLeads;
        return await processLeadsConversion(leadsToConvert, clientId);
    }
    catch (error) {
        logger.error('❌ Conversion service error:', error);
        // Handle network errors
        if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
            return {
                success: false,
                count: 0,
                error: 'Netwerkfout: Controleer je internetverbinding en probeer opnieuw.'
            };
        }
        // Handle Supabase/Database errors
        if (error && typeof error === 'object' && 'code' in error) {
            const dbError = error;
            if (dbError.code === 'PGRST116' || dbError.message?.includes('row-level security')) {
                return {
                    success: false,
                    count: 0,
                    error: 'Geen toegang tot leads data. Log opnieuw in en selecteer een actieve client.'
                };
            }
            if (dbError.code === '42501' || dbError.message?.includes('permission denied')) {
                return {
                    success: false,
                    count: 0,
                    error: 'Onvoldoende rechten. Neem contact op met support.'
                };
            }
        }
        return {
            success: false,
            count: 0,
            error: error instanceof Error ? `Conversie fout: ${error.message}` : 'Onbekende conversie fout'
        };
    }
}
/**
 * Show minimalistic B2B toast notification
 */
export function showConversionToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.className = `fixed top-4 right-4 px-4 py-2 rounded-md shadow-lg z-50 text-sm font-medium ${type === 'success'
        ? 'bg-black text-white'
        : 'bg-red-900 text-white'}`;
    document.body.appendChild(toast);
    setTimeout(() => {
        if (document.body.contains(toast)) {
            document.body.removeChild(toast);
        }
    }, 3000);
}
