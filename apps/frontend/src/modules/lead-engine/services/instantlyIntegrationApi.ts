import { 
  InstantlyWebhookPayload, 
  CampaignValidationResult, 
  InstantlyIntegrationResponse,
  AcceptStartResult
} from '../types';

interface CampaignData {
  id: string;
  name: string;
  status: string;
  channel: string;
  audience_filter: any;
  subject_a: string | null;
  subject_b: string | null;
  subject_c: string | null;
  email_a: string | null;
  email_b: string | null;
  email_c: string | null;
  created_at: string;
}

// Configuration
const getWebhookConfig = () => {
  // Use the new N8N endpoint directly
  const directUrl = 'https://buildrs.app.n8n.cloud/webhook/be80aa4b-7f06-4227-9e7f-1668d0edc1ff';
  const token = import.meta.env.VITE_N8N_WEBHOOK_TOKEN;
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  
  // Use Supabase Edge Function as CORS proxy
  const proxyUrl = supabaseUrl ? `${supabaseUrl}/functions/v1/webhook-proxy` : null;
  
  return { 
    directUrl, 
    proxyUrl, 
    token,
    useProxy: !!proxyUrl // Use proxy if Supabase URL is available
  };
};

// Validation Logic
export const validateCampaignForActivation = (
  campaign: CampaignData, 
  clientId: string | null
): CampaignValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Client ID validation
  if (!clientId) {
    errors.push('Geen client ID beschikbaar');
  }

  // Campaign exists and basic properties
  if (!campaign) {
    errors.push('Campagne niet gevonden');
    return { isValid: false, errors, warnings };
  }

  // Channel validation
  if (campaign.channel !== 'email') {
    errors.push('Alleen email campagnes kunnen worden geactiveerd');
  }

  // Name validation
  if (!campaign.name?.trim()) {
    errors.push('Campagne naam is verplicht');
  }

  // Content validation - Variant A is verplicht
  if (!campaign.subject_a?.trim()) {
    errors.push('Onderwerp voor variant A is verplicht');
  }
  
  if (!campaign.email_a?.trim()) {
    errors.push('Email content voor variant A is verplicht');
  }

  // Audience filter validation
  if (!campaign.audience_filter) {
    warnings.push('Geen doelgroep filters ingesteld - campagne zal naar alle leads gaan');
  } else {
    const filter = campaign.audience_filter;
    const hasFilters = Object.values(filter).some(value => {
      if (Array.isArray(value)) return value.length > 0;
      if (typeof value === 'object' && value !== null) {
        return Object.values(value).some(v => v !== null && v !== undefined && v !== '');
      }
      return value !== null && value !== undefined && value !== '';
    });
    
    if (!hasFilters) {
      warnings.push('Doelgroep filters zijn leeg - campagne zal naar alle leads gaan');
    }
  }

  // Status validation
  const validStatuses = ['draft', 'concept', 'planned'];
  if (!validStatuses.includes(campaign.status)) {
    errors.push(`Campagne status "${campaign.status}" kan niet worden geactiveerd. Alleen draft, concept of planned campagnes kunnen worden gestart.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

// Payload Building
const buildWebhookPayload = (
  campaign: CampaignData,
  clientId: string
): InstantlyWebhookPayload => {
  // Generate idempotency key based on campaign ID and last updated timestamp
  const idempotencyKey = `${campaign.id}-${new Date(campaign.created_at).getTime()}`;
  
  // Build variants object
  const variants: InstantlyWebhookPayload['campaign']['variants'] = {
    A: {
      subject: campaign.subject_a || '',
      body: campaign.email_a || ''
    }
  };

  // Add variant B if it exists
  if (campaign.subject_b && campaign.email_b) {
    variants.B = {
      subject: campaign.subject_b,
      body: campaign.email_b
    };
  }

  // Add variant C if it exists (could be follow-up email)
  if (campaign.subject_c && campaign.email_c) {
    variants.C = {
      subject: campaign.subject_c,
      body: campaign.email_c
    };
  }

  return {
    event: 'create_instantly_campaign',
    idempotency_key: idempotencyKey,
    client_id: clientId,
    campaign: {
      id: campaign.id,
      name: campaign.name,
      channel: campaign.channel,
      status: 'draft', // Always send as draft to n8n
      audience_filter: campaign.audience_filter,
      variants
    }
  };
};

// HTTP Request with retry logic
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const sendWebhookRequest = async (
  payload: InstantlyWebhookPayload,
  maxRetries: number = 3
): Promise<InstantlyIntegrationResponse> => {
  const { directUrl, proxyUrl, token, useProxy } = getWebhookConfig();
  
  // Import Supabase client for authenticated requests to proxy
  const supabase = (await import('../../../services/supabase')).supabase;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      console.log(`🚀 Sending webhook request (attempt ${attempt + 1}/${maxRetries})`, {
        useProxy,
        targetUrl: directUrl,
        proxyUrl,
        campaignId: payload.campaign.id,
        idempotencyKey: payload.idempotency_key
      });

      let response: Response;

      if (useProxy && proxyUrl) {
        // Use Supabase Edge Function proxy to avoid CORS
        const proxyPayload = {
          url: directUrl,
          method: 'POST',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
          body: payload
        };

        // Get auth token for Supabase request
        const { data: { session } } = await supabase.auth.getSession();
        const authToken = session?.access_token;

        if (!authToken) {
          throw new Error('No authentication token available for proxy request');
        }

        response = await fetch(proxyUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`,
            'X-Idempotency-Key': payload.idempotency_key,
          },
          body: JSON.stringify(proxyPayload),
          signal: AbortSignal.timeout(30000) // 30 second timeout for proxy
        });
      } else {
        // Direct request (fallback for development or if proxy unavailable)
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': payload.idempotency_key,
        };
        
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        response = await fetch(directUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(10000) // 10 second timeout
        });
      }

      // Handle different response status codes
      if (response.ok || response.status === 409) {
        // 200-299 or 409 (conflict) are considered success for idempotency
        const responseData = await response.json().catch(() => ({}));
        
        console.log('✅ Webhook request successful', {
          status: response.status,
          campaignId: payload.campaign.id
        });
        
        return {
          success: true,
          message: response.status === 409 
            ? 'Campagne was al eerder aangemaakt' 
            : 'Campagne succesvol doorgestuurd naar Instantly',
          campaignId: payload.campaign.id
        };
      }

      // Handle 4xx errors (don't retry except for 409 and 422)
      if (response.status >= 400 && response.status < 500) {
        if (response.status === 422) {
          // Validation errors might be temporary, allow one retry
          if (attempt === 0) {
            console.warn(`⚠️ Validation error (422), retrying once...`);
            await delay(1000);
            continue;
          }
        }
        
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Client error from webhook', {
          status: response.status,
          error: errorData
        });
        
        return {
          success: false,
          error: `Webhook error: ${response.status} - ${errorData.message || 'Invalid request'}`
        };
      }

      // Handle 5xx errors (retry)
      if (response.status >= 500) {
        console.warn(`⚠️ Server error (${response.status}), retrying...`);
        if (attempt < maxRetries - 1) {
          // Exponential backoff: 500ms, 1s, 2s
          const backoffMs = 500 * Math.pow(2, attempt);
          await delay(backoffMs);
          continue;
        }
      }

      // If we get here, it's the final attempt and failed
      return {
        success: false,
        error: `Webhook failed with status ${response.status} after ${maxRetries} attempts`
      };

    } catch (error: any) {
      console.warn(`⚠️ Network error on attempt ${attempt + 1}:`, error.message);
      
      // Special handling for CORS errors - try direct call if proxy failed
      if (useProxy && (error.message.includes('CORS') || error.message.includes('Failed to fetch'))) {
        console.log('🔄 CORS error with proxy, attempting direct call as fallback...');
        try {
          const headers: HeadersInit = {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': payload.idempotency_key,
          };
          
          if (token) {
            headers['Authorization'] = `Bearer ${token}`;
          }

          const directResponse = await fetch(directUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(10000)
          });

          // If direct call succeeds, process the response
          if (directResponse.ok || directResponse.status === 409) {
            const responseData = await directResponse.json().catch(() => ({}));
            
            console.log('✅ Direct webhook fallback successful', {
              status: directResponse.status,
              campaignId: payload.campaign.id
            });
            
            return {
              success: true,
              message: directResponse.status === 409 
                ? 'Campagne was al eerder aangemaakt' 
                : 'Campagne succesvol doorgestuurd naar Instantly (direct)',
              campaignId: payload.campaign.id
            };
          }
        } catch (directError: any) {
          console.warn('⚠️ Direct call fallback also failed:', directError.message);
        }
      }
      
      // Don't retry on timeout errors on final attempt
      if (attempt === maxRetries - 1) {
        return {
          success: false,
          error: `Network error after ${maxRetries} attempts: ${error.message}`
        };
      }
      
      // Exponential backoff for network errors
      const backoffMs = 500 * Math.pow(2, attempt);
      await delay(backoffMs);
    }
  }

  return {
    success: false,
    error: `Failed after ${maxRetries} attempts`
  };
};

// Main Accept & Start Function
export const acceptAndStartCampaign = async (
  campaign: CampaignData,
  clientId: string | null
): Promise<AcceptStartResult> => {
  try {
    // Step 1: Validate campaign
    const validation = validateCampaignForActivation(campaign, clientId);
    if (!validation.isValid) {
      return {
        success: false,
        message: `Validatie gefaald: ${validation.errors.join(', ')}`
      };
    }

    // Step 2: Show warnings if any (but continue)
    if (validation.warnings && validation.warnings.length > 0) {
      console.warn('⚠️ Campaign validation warnings:', validation.warnings);
    }

    // Step 3: Build and send webhook payload
    const payload = buildWebhookPayload(campaign, clientId!);
    const webhookResult = await sendWebhookRequest(payload);

    if (!webhookResult.success) {
      return {
        success: false,
        message: webhookResult.error || 'Webhook request failed'
      };
    }

    // Step 4: Return success
    return {
      success: true,
      message: webhookResult.message || 'Campagne succesvol geactiveerd'
    };

  } catch (error: any) {
    console.error('❌ Error in acceptAndStartCampaign:', error);
    return {
      success: false,
      message: `Onverwachte fout: ${error.message}`,
      error: error.message
    };
  }
};

// Utility function to check if campaign can be started
export const canCampaignBeStarted = (campaign: CampaignData): boolean => {
  if (!campaign) return false;
  
  const validStatuses = ['draft', 'concept', 'planned'];
  return campaign.channel === 'email' && validStatuses.includes(campaign.status);
};