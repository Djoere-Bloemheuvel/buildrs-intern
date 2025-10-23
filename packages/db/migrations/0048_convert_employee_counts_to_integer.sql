-- Convert employee_count columns from text to integer
-- This migration safely converts text values to integers, handling non-numeric values

-- First, drop dependent objects that reference employee_count column
DROP FUNCTION IF EXISTS get_email_ready_leads(text,text[],text[],text[],text[],text[],text[],integer,integer,text,text,integer,integer) CASCADE;
DROP VIEW IF EXISTS email_ready_leads CASCADE;

-- Check if companies.employee_count needs conversion
-- Only update if column is text type
DO $$
BEGIN
  -- Check if column is text type
  IF (SELECT data_type FROM information_schema.columns 
      WHERE table_name = 'companies' 
      AND column_name = 'employee_count') = 'text' THEN
    
    -- Update companies.employee_count column
    -- Convert valid numeric text to integers, set NULL for non-numeric values
    UPDATE companies 
    SET employee_count = CASE 
      WHEN employee_count ~ '^[0-9]+$' THEN employee_count::integer::text
      ELSE NULL 
    END 
    WHERE employee_count IS NOT NULL;

    -- Change column type for companies table
    ALTER TABLE companies 
    ALTER COLUMN employee_count TYPE integer 
    USING CASE 
      WHEN employee_count ~ '^[0-9]+$' THEN employee_count::integer
      ELSE NULL 
    END;
    
    RAISE NOTICE 'Converted companies.employee_count from text to integer';
  ELSE
    RAISE NOTICE 'companies.employee_count is already integer type';
  END IF;
END $$;

-- Check if raw_salesnav_leads.linkedin_company_employee_count needs conversion
-- Only update if column is text type
DO $$
BEGIN
  -- Check if column is text type
  IF (SELECT data_type FROM information_schema.columns 
      WHERE table_name = 'raw_salesnav_leads' 
      AND column_name = 'linkedin_company_employee_count') = 'text' THEN
    
    -- Update raw_salesnav_leads.linkedin_company_employee_count column
    -- Convert valid numeric text to integers, set NULL for non-numeric values
    UPDATE raw_salesnav_leads 
    SET linkedin_company_employee_count = CASE 
      WHEN linkedin_company_employee_count ~ '^[0-9]+$' THEN linkedin_company_employee_count::integer::text
      ELSE NULL 
    END 
    WHERE linkedin_company_employee_count IS NOT NULL;

    -- Change column type for raw_salesnav_leads table
    ALTER TABLE raw_salesnav_leads 
    ALTER COLUMN linkedin_company_employee_count TYPE integer 
    USING CASE 
      WHEN linkedin_company_employee_count ~ '^[0-9]+$' THEN linkedin_company_employee_count::integer
      ELSE NULL 
    END;
    
    RAISE NOTICE 'Converted raw_salesnav_leads.linkedin_company_employee_count from text to integer';
  ELSE
    RAISE NOTICE 'raw_salesnav_leads.linkedin_company_employee_count is already integer type';
  END IF;
END $$;

-- Note: email_ready_leads view will be recreated separately using the existing SQL file