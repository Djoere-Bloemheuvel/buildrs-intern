-- Migration: Add segment_ids field to campaigns table
-- Description: Add support for storing selected segment IDs in campaigns

-- Add segment_ids column to campaigns table
ALTER TABLE campaigns 
ADD COLUMN segment_ids UUID[] DEFAULT '{}';

-- Add index for querying campaigns by segment IDs
CREATE INDEX idx_campaigns_segment_ids ON campaigns USING GIN(segment_ids);

-- Add comment explaining the field
COMMENT ON COLUMN campaigns.segment_ids IS 'Array of segment IDs that this campaign targets';

-- Create function to get campaigns using a specific segment
CREATE OR REPLACE FUNCTION get_campaigns_using_segment(target_segment_id UUID)
RETURNS TABLE(
  campaign_id UUID,
  campaign_name TEXT,
  campaign_status TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY INVOKER
AS $$
  SELECT 
    c.id as campaign_id,
    c.name as campaign_name,
    c.status as campaign_status,
    c.created_at
  FROM campaigns c
  WHERE target_segment_id = ANY(c.segment_ids)
  ORDER BY c.created_at DESC;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_campaigns_using_segment TO authenticated;
GRANT EXECUTE ON FUNCTION get_campaigns_using_segment TO service_role;

-- Create function to combine segment filters for campaign audience
CREATE OR REPLACE FUNCTION get_combined_segment_filters(segment_id_array UUID[])
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
AS $$
DECLARE
  combined_filters JSONB;
  segment_record RECORD;
  include_filters JSONB := '{"functionGroups": [], "industries": [], "subIndustries": [], "countries": [], "states": [], "cities": [], "seniorities": [], "jobTitles": [], "marketSegments": [], "businessModels": []}';
  exclude_filters JSONB := '{"functionGroups": [], "industries": [], "subIndustries": [], "countries": [], "states": [], "cities": [], "seniorities": [], "jobTitles": [], "marketSegments": [], "businessModels": []}';
BEGIN
  -- Initialize empty combined filters
  combined_filters := jsonb_build_object(
    'include', include_filters,
    'exclude', exclude_filters
  );
  
  -- If no segments provided, return empty filters
  IF segment_id_array IS NULL OR array_length(segment_id_array, 1) IS NULL THEN
    RETURN combined_filters;
  END IF;
  
  -- Loop through each segment and combine filters
  FOR segment_record IN 
    SELECT filters FROM segments 
    WHERE id = ANY(segment_id_array)
  LOOP
    -- Combine include filters (union)
    IF segment_record.filters->'include' IS NOT NULL THEN
      -- Function Groups
      IF segment_record.filters->'include'->'functionGroups' IS NOT NULL THEN
        include_filters := jsonb_set(
          include_filters,
          '{functionGroups}',
          (include_filters->'functionGroups') || (segment_record.filters->'include'->'functionGroups')
        );
      END IF;
      
      -- Industries
      IF segment_record.filters->'include'->'industries' IS NOT NULL THEN
        include_filters := jsonb_set(
          include_filters,
          '{industries}',
          (include_filters->'industries') || (segment_record.filters->'include'->'industries')
        );
      END IF;
      
      -- Countries
      IF segment_record.filters->'include'->'countries' IS NOT NULL THEN
        include_filters := jsonb_set(
          include_filters,
          '{countries}',
          (include_filters->'countries') || (segment_record.filters->'include'->'countries')
        );
      END IF;
      
      -- Seniorities
      IF segment_record.filters->'include'->'seniorities' IS NOT NULL THEN
        include_filters := jsonb_set(
          include_filters,
          '{seniorities}',
          (include_filters->'seniorities') || (segment_record.filters->'include'->'seniorities')
        );
      END IF;
      
      -- Job Titles
      IF segment_record.filters->'include'->'jobTitles' IS NOT NULL THEN
        include_filters := jsonb_set(
          include_filters,
          '{jobTitles}',
          (include_filters->'jobTitles') || (segment_record.filters->'include'->'jobTitles')
        );
      END IF;
      
      -- Market Segments
      IF segment_record.filters->'include'->'marketSegments' IS NOT NULL THEN
        include_filters := jsonb_set(
          include_filters,
          '{marketSegments}',
          (include_filters->'marketSegments') || (segment_record.filters->'include'->'marketSegments')
        );
      END IF;
    END IF;
  END LOOP;
  
  -- Remove duplicates from arrays using a simple approach
  -- (PostgreSQL's jsonb doesn't have native deduplication, but the RPC functions handle this)
  
  combined_filters := jsonb_set(combined_filters, '{include}', include_filters);
  
  RETURN combined_filters;
END;
$$;

-- Grant permissions for the new function
GRANT EXECUTE ON FUNCTION get_combined_segment_filters TO authenticated;
GRANT EXECUTE ON FUNCTION get_combined_segment_filters TO service_role;