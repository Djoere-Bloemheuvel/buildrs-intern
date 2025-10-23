-- Migration: Auto-update segment lead counts when data changes
-- Description: Create triggers to automatically refresh segment counts when email_ready_leads changes

-- Function to refresh all segment lead counts for affected clients
CREATE OR REPLACE FUNCTION refresh_segment_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  segment_record RECORD;
  new_count INTEGER;
BEGIN
  -- Only proceed if this is a meaningful change
  IF TG_OP = 'UPDATE' AND OLD IS NOT DISTINCT FROM NEW THEN
    RETURN NEW;
  END IF;
  
  -- For all segments, recalculate their lead counts
  -- This could be optimized to only update segments that might be affected
  FOR segment_record IN 
    SELECT DISTINCT s.id, s.client_id, s.filters 
    FROM segments s
  LOOP
    BEGIN
      -- Get the current count using our RPC function
      SELECT json_array_elements(
        get_filtered_email_ready_leads(
          -- Map segment filters to RPC parameters
          include_function_groups := CASE 
            WHEN segment_record.filters->'include'->>'functionGroups' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'functionGroups'))
            ELSE NULL 
          END,
          include_industries := CASE 
            WHEN segment_record.filters->'include'->>'industries' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'industries'))
            ELSE NULL 
          END,
          include_sub_industries := CASE 
            WHEN segment_record.filters->'include'->>'subIndustries' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'subIndustries'))
            ELSE NULL 
          END,
          include_market_segments := CASE 
            WHEN segment_record.filters->'include'->>'marketSegments' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'marketSegments'))
            ELSE NULL 
          END,
          include_business_models := CASE 
            WHEN segment_record.filters->'include'->>'businessModels' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'businessModels'))
            ELSE NULL 
          END,
          include_countries := CASE 
            WHEN segment_record.filters->'include'->>'countries' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'countries'))
            ELSE NULL 
          END,
          include_states := CASE 
            WHEN segment_record.filters->'include'->>'states' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'states'))
            ELSE NULL 
          END,
          include_cities := CASE 
            WHEN segment_record.filters->'include'->>'cities' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'cities'))
            ELSE NULL 
          END,
          include_seniorities := CASE 
            WHEN segment_record.filters->'include'->>'seniorities' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'seniorities'))
            ELSE NULL 
          END,
          include_job_titles := CASE 
            WHEN segment_record.filters->'include'->>'jobTitles' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'jobTitles'))
            ELSE NULL 
          END,
          
          -- Exclude parameters
          exclude_function_groups := CASE 
            WHEN segment_record.filters->'exclude'->>'functionGroups' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'functionGroups'))
            ELSE NULL 
          END,
          exclude_industries := CASE 
            WHEN segment_record.filters->'exclude'->>'industries' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'industries'))
            ELSE NULL 
          END,
          exclude_sub_industries := CASE 
            WHEN segment_record.filters->'exclude'->>'subIndustries' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'subIndustries'))
            ELSE NULL 
          END,
          exclude_market_segments := CASE 
            WHEN segment_record.filters->'exclude'->>'marketSegments' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'marketSegments'))
            ELSE NULL 
          END,
          exclude_business_models := CASE 
            WHEN segment_record.filters->'exclude'->>'businessModels' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'businessModels'))
            ELSE NULL 
          END,
          exclude_countries := CASE 
            WHEN segment_record.filters->'exclude'->>'countries' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'countries'))
            ELSE NULL 
          END,
          exclude_states := CASE 
            WHEN segment_record.filters->'exclude'->>'states' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'states'))
            ELSE NULL 
          END,
          exclude_cities := CASE 
            WHEN segment_record.filters->'exclude'->>'cities' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'cities'))
            ELSE NULL 
          END,
          exclude_seniorities := CASE 
            WHEN segment_record.filters->'exclude'->>'seniorities' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'seniorities'))
            ELSE NULL 
          END,
          exclude_job_titles := CASE 
            WHEN segment_record.filters->'exclude'->>'jobTitles' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'exclude'->'jobTitles'))
            ELSE NULL 
          END,
          
          -- Company size (simplified for trigger)
          company_size_min := (segment_record.filters->'companySize'->>'min')::int,
          company_size_max := (segment_record.filters->'companySize'->>'max')::int,
          
          count_only := true
        )
      ) -> 'lead_count' INTO new_count;
      
      -- Update the segment if the count changed
      UPDATE segments 
      SET 
        lead_count = COALESCE(new_count, 0),
        last_updated = CURRENT_TIMESTAMP
      WHERE id = segment_record.id 
        AND lead_count != COALESCE(new_count, 0);
        
    EXCEPTION
      WHEN OTHERS THEN
        -- Log error but don't fail the trigger
        RAISE WARNING 'Failed to update segment % lead count: %', segment_record.id, SQLERRM;
    END;
  END LOOP;
  
  -- Return the appropriate record
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$;

-- Create trigger on leads table (if it exists)
-- Note: email_ready_leads is a view, so we trigger on the underlying leads table
DROP TRIGGER IF EXISTS trigger_refresh_segment_counts ON leads;
CREATE TRIGGER trigger_refresh_segment_counts
  AFTER INSERT OR UPDATE OR DELETE ON leads
  FOR EACH STATEMENT -- Statement-level trigger to avoid multiple executions
  EXECUTE FUNCTION refresh_segment_counts();

-- Create trigger on companies table for company-related changes
DROP TRIGGER IF EXISTS trigger_refresh_segment_counts_companies ON companies;
CREATE TRIGGER trigger_refresh_segment_counts_companies
  AFTER INSERT OR UPDATE OR DELETE ON companies
  FOR EACH STATEMENT
  EXECUTE FUNCTION refresh_segment_counts();

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION refresh_segment_counts TO authenticated;
GRANT EXECUTE ON FUNCTION refresh_segment_counts TO service_role;

-- Create a manual refresh function for bulk operations
CREATE OR REPLACE FUNCTION manually_refresh_all_segment_counts()
RETURNS TABLE(segment_id UUID, old_count INTEGER, new_count INTEGER)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  segment_record RECORD;
  calculated_count INTEGER;
BEGIN
  FOR segment_record IN 
    SELECT s.id, s.client_id, s.filters, s.lead_count as current_count
    FROM segments s
    ORDER BY s.created_at DESC
  LOOP
    BEGIN
      -- Calculate new count
      SELECT (json_array_elements(
        get_filtered_email_ready_leads(
          -- Include filters
          include_function_groups := CASE 
            WHEN segment_record.filters->'include'->>'functionGroups' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'functionGroups'))
            ELSE NULL 
          END,
          include_industries := CASE 
            WHEN segment_record.filters->'include'->>'industries' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'industries'))
            ELSE NULL 
          END,
          include_countries := CASE 
            WHEN segment_record.filters->'include'->>'countries' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'countries'))
            ELSE NULL 
          END,
          include_seniorities := CASE 
            WHEN segment_record.filters->'include'->>'seniorities' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'seniorities'))
            ELSE NULL 
          END,
          include_job_titles := CASE 
            WHEN segment_record.filters->'include'->>'jobTitles' IS NOT NULL 
            THEN ARRAY(SELECT jsonb_array_elements_text(segment_record.filters->'include'->'jobTitles'))
            ELSE NULL 
          END,
          count_only := true
        )
      ) -> 'lead_count')::INTEGER INTO calculated_count;
      
      -- Update the segment
      UPDATE segments 
      SET 
        lead_count = COALESCE(calculated_count, 0),
        last_updated = CURRENT_TIMESTAMP
      WHERE id = segment_record.id;
      
      -- Return the result
      segment_id := segment_record.id;
      old_count := segment_record.current_count;
      new_count := COALESCE(calculated_count, 0);
      RETURN NEXT;
      
    EXCEPTION
      WHEN OTHERS THEN
        -- Return error info
        segment_id := segment_record.id;
        old_count := segment_record.current_count;
        new_count := -1; -- Error indicator
        RETURN NEXT;
    END;
  END LOOP;
END;
$$;

-- Grant permissions for manual refresh
GRANT EXECUTE ON FUNCTION manually_refresh_all_segment_counts TO authenticated;
GRANT EXECUTE ON FUNCTION manually_refresh_all_segment_counts TO service_role;