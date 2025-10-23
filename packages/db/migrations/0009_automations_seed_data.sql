-- =====================================================
-- Automations System Seed Data
-- Templates, versions, and demo automations
-- =====================================================

-- =====================================================
-- AUTOMATION TEMPLATES
-- =====================================================

-- Insert core automation templates
INSERT INTO automation_templates (id, type, name, display_name, description, category, tags) VALUES 
(
    '550e8400-e29b-41d4-a716-446655440001'::UUID,
    'smart_conversion',
    'lead_to_deal_converter',
    'Smart Lead to Deal Conversion',
    'Automatically converts qualified leads into deals based on scoring criteria and engagement patterns',
    'lead_management',
    ARRAY['conversion', 'scoring', 'deals', 'automation']
),
(
    '550e8400-e29b-41d4-a716-446655440002'::UUID,
    'smart_assign',
    'territory_based_assignment',
    'Smart Territory-Based Assignment',
    'Assigns leads and deals to sales reps based on territory, workload, and expertise matching',
    'assignment',
    ARRAY['assignment', 'territory', 'workload', 'routing']
),
(
    '550e8400-e29b-41d4-a716-446655440003'::UUID,
    'email_sequence',
    'nurture_campaign',
    'Lead Nurturing Email Sequence',
    'Automated email sequences for lead nurturing with personalization and timing optimization',
    'marketing',
    ARRAY['email', 'nurturing', 'sequences', 'personalization']
),
(
    '550e8400-e29b-41d4-a716-446655440004'::UUID,
    'lead_scoring',
    'behavioral_scoring',
    'Behavioral Lead Scoring',
    'Scores leads based on engagement, demographics, and behavioral patterns',
    'scoring',
    ARRAY['scoring', 'behavioral', 'engagement', 'qualification']
),
(
    '550e8400-e29b-41d4-a716-446655440005'::UUID,
    'deal_followup',
    'deal_stage_automation',
    'Deal Stage Follow-up Automation',
    'Automated follow-ups and reminders based on deal stage progression and timing',
    'sales',
    ARRAY['deals', 'followup', 'stages', 'reminders']
),
(
    '550e8400-e29b-41d4-a716-446655440006'::UUID,
    'data_enrichment',
    'company_enrichment',
    'Company Data Enrichment',
    'Enriches company and contact data from external sources and APIs',
    'data',
    ARRAY['enrichment', 'data', 'apis', 'enhancement']
)
ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    description = EXCLUDED.description,
    updated_at = NOW();

-- =====================================================
-- AUTOMATION TEMPLATE VERSIONS
-- =====================================================

-- Smart Conversion Template (v1)
INSERT INTO automation_template_versions (
    template_id,
    version,
    config_schema,
    filter_schema,
    default_action_config,
    default_filter,
    default_schedule_cron,
    is_stable,
    changelog
) VALUES (
    '550e8400-e29b-41d4-a716-446655440001'::UUID,
    1,
    -- Config Schema (JSON Schema)
    '{
        "type": "object",
        "properties": {
            "scoring_threshold": {
                "type": "integer",
                "minimum": 1,
                "maximum": 100,
                "description": "Minimum score required for conversion",
                "default": 75
            },
            "target_pipeline_id": {
                "type": "string",
                "format": "uuid",
                "description": "Pipeline to create deals in"
            },
            "target_stage_id": {
                "type": "string", 
                "format": "uuid",
                "description": "Initial stage for new deals"
            },
            "deal_value_estimation": {
                "type": "object",
                "properties": {
                    "enabled": {"type": "boolean", "default": true},
                    "method": {"type": "string", "enum": ["fixed", "company_size", "industry"], "default": "company_size"},
                    "fixed_value": {"type": "number", "minimum": 0},
                    "size_multipliers": {
                        "type": "object",
                        "patternProperties": {
                            ".*": {"type": "number", "minimum": 0}
                        }
                    }
                }
            },
            "assignment_rules": {
                "type": "object",
                "properties": {
                    "enabled": {"type": "boolean", "default": false},
                    "method": {"type": "string", "enum": ["round_robin", "territory", "random"]},
                    "territory_field": {"type": "string"}
                }
            }
        },
        "required": ["scoring_threshold", "target_pipeline_id", "target_stage_id"]
    }',
    -- Filter Schema
    '{
        "type": "object",
        "properties": {
            "lead_sources": {
                "type": "array",
                "items": {"type": "string"},
                "description": "Include only leads from these sources"
            },
            "min_company_size": {
                "type": "integer",
                "minimum": 1,
                "description": "Minimum company size"
            },
            "excluded_industries": {
                "type": "array", 
                "items": {"type": "string"},
                "description": "Industries to exclude"
            },
            "engagement_requirements": {
                "type": "object",
                "properties": {
                    "email_opened": {"type": "boolean"},
                    "website_visited": {"type": "boolean"},
                    "form_submitted": {"type": "boolean"}
                }
            }
        }
    }',
    -- Default Action Config
    '{
        "scoring_threshold": 75,
        "deal_value_estimation": {
            "enabled": true,
            "method": "company_size",
            "size_multipliers": {
                "1-10": 5000,
                "11-50": 15000,
                "51-200": 50000,
                "201-500": 100000,
                "500+": 250000
            }
        },
        "assignment_rules": {
            "enabled": false,
            "method": "round_robin"
        }
    }',
    -- Default Filter
    '{
        "min_company_size": 10,
        "engagement_requirements": {
            "email_opened": true,
            "website_visited": false,
            "form_submitted": false
        }
    }',
    '0 */2 * * *', -- Every 2 hours
    true,
    'Initial stable version with basic lead to deal conversion'
);

-- Smart Assignment Template (v1)
INSERT INTO automation_template_versions (
    template_id,
    version,
    config_schema,
    filter_schema,
    default_action_config,
    default_filter,
    default_schedule_cron,
    is_stable,
    changelog
) VALUES (
    '550e8400-e29b-41d4-a716-446655440002'::UUID,
    1,
    '{
        "type": "object",
        "properties": {
            "assignment_method": {
                "type": "string",
                "enum": ["round_robin", "territory", "workload", "expertise"],
                "default": "territory"
            },
            "territory_mapping": {
                "type": "object",
                "description": "Territory to user mappings"
            },
            "workload_balancing": {
                "type": "object",
                "properties": {
                    "enabled": {"type": "boolean", "default": true},
                    "max_assignments_per_day": {"type": "integer", "minimum": 1, "default": 10},
                    "consider_deal_value": {"type": "boolean", "default": true}
                }
            },
            "expertise_matching": {
                "type": "object",
                "properties": {
                    "enabled": {"type": "boolean", "default": false},
                    "industry_specialists": {"type": "object"},
                    "company_size_specialists": {"type": "object"}
                }
            },
            "notification_settings": {
                "type": "object",
                "properties": {
                    "notify_assignee": {"type": "boolean", "default": true},
                    "email_template": {"type": "string"},
                    "slack_webhook": {"type": "string"}
                }
            }
        },
        "required": ["assignment_method"]
    }',
    '{
        "type": "object",
        "properties": {
            "entity_types": {
                "type": "array",
                "items": {"type": "string", "enum": ["leads", "deals", "companies"]},
                "default": ["leads"]
            },
            "priority_levels": {
                "type": "array",
                "items": {"type": "string"},
                "description": "Only assign entities with these priority levels"
            },
            "value_threshold": {
                "type": "number",
                "minimum": 0,
                "description": "Minimum deal/lead value for assignment"
            }
        }
    }',
    '{
        "assignment_method": "territory",
        "workload_balancing": {
            "enabled": true,
            "max_assignments_per_day": 10,
            "consider_deal_value": true
        },
        "notification_settings": {
            "notify_assignee": true
        }
    }',
    '{
        "entity_types": ["leads"],
        "priority_levels": ["high", "medium"]
    }',
    '*/15 * * * *', -- Every 15 minutes
    true,
    'Initial version with territory and workload-based assignment'
);

-- Email Sequence Template (v1)
INSERT INTO automation_template_versions (
    template_id,
    version,
    config_schema,
    filter_schema, 
    default_action_config,
    default_filter,
    is_stable,
    changelog
) VALUES (
    '550e8400-e29b-41d4-a716-446655440003'::UUID,
    1,
    '{
        "type": "object",
        "properties": {
            "sequence_type": {
                "type": "string",
                "enum": ["welcome", "nurture", "reengagement", "followup"],
                "default": "nurture"
            },
            "emails": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "delay_days": {"type": "integer", "minimum": 0},
                        "subject": {"type": "string"},
                        "template_id": {"type": "string"},
                        "personalization": {"type": "object"},
                        "conditions": {"type": "object"}
                    },
                    "required": ["delay_days", "subject", "template_id"]
                }
            },
            "exit_conditions": {
                "type": "object",
                "properties": {
                    "email_reply": {"type": "boolean", "default": true},
                    "deal_created": {"type": "boolean", "default": true},
                    "unsubscribe": {"type": "boolean", "default": true},
                    "engagement_threshold": {"type": "number"}
                }
            },
            "personalization": {
                "type": "object",
                "properties": {
                    "use_company_data": {"type": "boolean", "default": true},
                    "use_behavioral_data": {"type": "boolean", "default": false},
                    "custom_fields": {"type": "array", "items": {"type": "string"}}
                }
            }
        },
        "required": ["sequence_type", "emails"]
    }',
    '{
        "type": "object", 
        "properties": {
            "lead_sources": {"type": "array", "items": {"type": "string"}},
            "company_size_range": {
                "type": "object",
                "properties": {
                    "min": {"type": "integer", "minimum": 1},
                    "max": {"type": "integer", "minimum": 1}
                }
            },
            "industries": {"type": "array", "items": {"type": "string"}},
            "engagement_score_min": {"type": "number", "minimum": 0, "maximum": 100}
        }
    }',
    '{
        "sequence_type": "nurture",
        "emails": [
            {
                "delay_days": 0,
                "subject": "Welcome to {{company_name}} - Lets get started!",
                "template_id": "welcome_email_1"
            },
            {
                "delay_days": 3,
                "subject": "{{first_name}}, see how companies like {{company_name}} save time",
                "template_id": "nurture_email_1"
            },
            {
                "delay_days": 7,
                "subject": "Quick question about {{company_name}}s {{industry}} challenges",
                "template_id": "nurture_email_2"
            }
        ],
        "exit_conditions": {
            "email_reply": true,
            "deal_created": true,
            "unsubscribe": true
        },
        "personalization": {
            "use_company_data": true,
            "use_behavioral_data": false
        }
    }',
    '{
        "company_size_range": {"min": 10, "max": 500},
        "engagement_score_min": 25
    }',
    true,
    'Multi-step nurture sequence with personalization'
);

-- Lead Scoring Template (v1)  
INSERT INTO automation_template_versions (
    template_id,
    version,
    config_schema,
    filter_schema,
    default_action_config,
    default_filter,
    default_schedule_cron,
    is_stable,
    changelog
) VALUES (
    '550e8400-e29b-41d4-a716-446655440004'::UUID,
    1,
    '{
        "type": "object",
        "properties": {
            "scoring_model": {
                "type": "string",
                "enum": ["behavioral", "demographic", "combined"],
                "default": "combined"
            },
            "behavioral_weights": {
                "type": "object",
                "properties": {
                    "email_open": {"type": "number", "default": 5},
                    "email_click": {"type": "number", "default": 10},
                    "website_visit": {"type": "number", "default": 8},
                    "page_time": {"type": "number", "default": 3},
                    "form_submit": {"type": "number", "default": 15},
                    "content_download": {"type": "number", "default": 12}
                }
            },
            "demographic_weights": {
                "type": "object",
                "properties": {
                    "company_size": {"type": "object"},
                    "industry_match": {"type": "number", "default": 20},
                    "job_title": {"type": "object"},
                    "geography": {"type": "object"}
                }
            },
            "decay_settings": {
                "type": "object",
                "properties": {
                    "enabled": {"type": "boolean", "default": true},
                    "decay_rate": {"type": "number", "default": 0.1},
                    "decay_interval_days": {"type": "integer", "default": 30}
                }
            }
        }
    }',
    '{
        "type": "object",
        "properties": {
            "score_range": {
                "type": "object", 
                "properties": {
                    "min": {"type": "number", "default": 0},
                    "max": {"type": "number", "default": 100}
                }
            },
            "last_activity_days": {"type": "integer", "description": "Only score leads active in last N days"}
        }
    }',
    '{
        "scoring_model": "combined",
        "behavioral_weights": {
            "email_open": 5,
            "email_click": 10,
            "website_visit": 8,
            "page_time": 3,
            "form_submit": 15,
            "content_download": 12
        },
        "demographic_weights": {
            "company_size": {
                "1-10": 5,
                "11-50": 15,
                "51-200": 25,
                "201-500": 30,
                "500+": 35
            },
            "industry_match": 20,
            "job_title": {
                "CEO": 30,
                "CTO": 25,
                "Director": 20,
                "Manager": 15,
                "Other": 5
            }
        },
        "decay_settings": {
            "enabled": true,
            "decay_rate": 0.1,
            "decay_interval_days": 30
        }
    }',
    '{
        "score_range": {"min": 0, "max": 100},
        "last_activity_days": 90
    }',
    '0 4 * * *', -- Daily at 4 AM
    true,
    'Combined behavioral and demographic scoring with decay'
);

-- Deal Follow-up Template (v1)
INSERT INTO automation_template_versions (
    template_id,
    version,
    config_schema,
    filter_schema,
    default_action_config,
    default_filter,
    is_stable,
    changelog
) VALUES (
    '550e8400-e29b-41d4-a716-446655440005'::UUID,
    1,
    '{
        "type": "object",
        "properties": {
            "follow_up_rules": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "stage_name": {"type": "string"},
                        "days_in_stage": {"type": "integer", "minimum": 1},
                        "action_type": {"type": "string", "enum": ["email", "task", "notification"]},
                        "template_id": {"type": "string"},
                        "escalation": {"type": "boolean", "default": false}
                    },
                    "required": ["stage_name", "days_in_stage", "action_type"]
                }
            },
            "escalation_settings": {
                "type": "object",
                "properties": {
                    "enabled": {"type": "boolean", "default": false},
                    "escalate_after_days": {"type": "integer", "minimum": 1},
                    "escalate_to_manager": {"type": "boolean", "default": true}
                }
            },
            "notification_channels": {
                "type": "array",
                "items": {"type": "string", "enum": ["email", "slack", "teams", "in_app"]},
                "default": ["email", "in_app"]
            }
        },
        "required": ["follow_up_rules"]
    }',
    '{
        "type": "object",
        "properties": {
            "pipeline_ids": {"type": "array", "items": {"type": "string"}},
            "deal_value_range": {
                "type": "object",
                "properties": {
                    "min": {"type": "number", "minimum": 0},
                    "max": {"type": "number", "minimum": 0}
                }
            },
            "exclude_stages": {"type": "array", "items": {"type": "string"}},
            "assigned_only": {"type": "boolean", "default": true}
        }
    }',
    '{
        "follow_up_rules": [
            {
                "stage_name": "Qualified",
                "days_in_stage": 3,
                "action_type": "email",
                "template_id": "qualified_followup"
            },
            {
                "stage_name": "Proposal",
                "days_in_stage": 7,
                "action_type": "task",
                "template_id": "proposal_reminder"
            },
            {
                "stage_name": "Negotiation", 
                "days_in_stage": 5,
                "action_type": "notification",
                "escalation": true
            }
        ],
        "escalation_settings": {
            "enabled": true,
            "escalate_after_days": 14,
            "escalate_to_manager": true
        },
        "notification_channels": ["email", "in_app"]
    }',
    '{
        "deal_value_range": {"min": 1000},
        "assigned_only": true,
        "exclude_stages": ["Won", "Lost", "Closed"]
    }',
    true,
    'Stage-based follow-up automation with escalation'
);

-- Data Enrichment Template (v1)
INSERT INTO automation_template_versions (
    template_id,
    version,
    config_schema,
    filter_schema,
    default_action_config,
    default_filter,
    default_schedule_cron,
    is_stable,
    changelog
) VALUES (
    '550e8400-e29b-41d4-a716-446655440006'::UUID,
    1,
    '{
        "type": "object",
        "properties": {
            "enrichment_sources": {
                "type": "array",
                "items": {"type": "string", "enum": ["clearbit", "apollo", "zoominfo", "linkedin"]},
                "default": ["clearbit"]
            },
            "fields_to_enrich": {
                "type": "array", 
                "items": {"type": "string"},
                "default": ["industry", "company_size", "technology", "social_profiles"]
            },
            "api_settings": {
                "type": "object",
                "properties": {
                    "rate_limit_per_hour": {"type": "integer", "default": 100},
                    "retry_failed": {"type": "boolean", "default": true},
                    "timeout_seconds": {"type": "integer", "default": 30}
                }
            },
            "data_quality": {
                "type": "object",
                "properties": {
                    "confidence_threshold": {"type": "number", "minimum": 0, "maximum": 1, "default": 0.8},
                    "overwrite_existing": {"type": "boolean", "default": false},
                    "validate_emails": {"type": "boolean", "default": true}
                }
            }
        },
        "required": ["enrichment_sources", "fields_to_enrich"]
    }',
    '{
        "type": "object",
        "properties": {
            "missing_fields_only": {"type": "boolean", "default": true},
            "created_within_days": {"type": "integer", "description": "Only enrich records created in last N days"},
            "company_size_range": {
                "type": "object",
                "properties": {
                    "min": {"type": "integer", "minimum": 1},
                    "max": {"type": "integer"}
                }
            }
        }
    }',
    '{
        "enrichment_sources": ["clearbit"],
        "fields_to_enrich": ["industry", "company_size", "technology", "social_profiles"],
        "api_settings": {
            "rate_limit_per_hour": 100,
            "retry_failed": true,
            "timeout_seconds": 30
        },
        "data_quality": {
            "confidence_threshold": 0.8,
            "overwrite_existing": false,
            "validate_emails": true
        }
    }',
    '{
        "missing_fields_only": true,
        "created_within_days": 7
    }',
    '0 2 * * *', -- Daily at 2 AM
    true,
    'Multi-source data enrichment with quality controls'
);

-- =====================================================
-- DEMO AUTOMATIONS (Sample instances)
-- =====================================================

-- Note: These will be created for specific clients in practice
-- This provides examples for testing and documentation

-- Example 1: Smart Conversion for a demo client
DO $$
DECLARE
    demo_client_id UUID;
    demo_pipeline_id UUID;  
    demo_stage_id UUID;
BEGIN
    -- Find or create a demo client (this would normally exist)
    SELECT id INTO demo_client_id FROM clients WHERE domain = 'demo.buildrs.ai' LIMIT 1;
    
    IF demo_client_id IS NOT NULL THEN
        -- Find a pipeline and stage (would normally exist)
        SELECT id INTO demo_pipeline_id FROM pipelines WHERE client_id = demo_client_id LIMIT 1;
        SELECT id INTO demo_stage_id FROM pipeline_stages WHERE pipeline_id = demo_pipeline_id LIMIT 1;
        
        IF demo_pipeline_id IS NOT NULL AND demo_stage_id IS NOT NULL THEN
            -- Create demo automation
            INSERT INTO automations (
                id,
                client_id,
                template_id,
                template_version,
                name,
                description,
                is_enabled,
                schedule_type,
                schedule_cron,
                action_config,
                filter,
                created_by
            ) VALUES (
                '660e8400-e29b-41d4-a716-446655440001'::UUID,
                demo_client_id,
                '550e8400-e29b-41d4-a716-446655440001'::UUID,
                1,
                'High-Value Lead Converter',
                'Converts leads with score > 80 and company size > 50 employees into deals',
                true,
                'schedule',
                '0 */2 * * *', -- Every 2 hours
                jsonb_build_object(
                    'scoring_threshold', 80,
                    'target_pipeline_id', demo_pipeline_id,
                    'target_stage_id', demo_stage_id,
                    'deal_value_estimation', jsonb_build_object(
                        'enabled', true,
                        'method', 'company_size',
                        'size_multipliers', jsonb_build_object(
                            '1-10', 3000,
                            '11-50', 10000,
                            '51-200', 35000,
                            '201-500', 75000,
                            '500+', 150000
                        )
                    )
                ),
                jsonb_build_object(
                    'min_company_size', 50,
                    'lead_sources', jsonb_build_array('website', 'linkedin', 'referral'),
                    'engagement_requirements', jsonb_build_object(
                        'email_opened', true,
                        'website_visited', true
                    )
                ),
                'system'
            ) ON CONFLICT (id) DO NOTHING;

            -- Create demo smart assignment automation
            INSERT INTO automations (
                id,
                client_id, 
                template_id,
                template_version,
                name,
                description,
                is_enabled,
                schedule_type,
                schedule_cron,
                action_config,
                filter
            ) VALUES (
                '660e8400-e29b-41d4-a716-446655440002'::UUID,
                demo_client_id,
                '550e8400-e29b-41d4-a716-446655440002'::UUID,
                1,
                'Territory-Based Lead Assignment',
                'Assigns new leads to sales reps based on territory and workload',
                true,
                'event', -- Event-driven
                null,
                jsonb_build_object(
                    'assignment_method', 'territory',
                    'territory_mapping', jsonb_build_object(
                        'north_america', jsonb_build_array('user_1', 'user_2'),
                        'europe', jsonb_build_array('user_3'),
                        'asia_pacific', jsonb_build_array('user_4')
                    ),
                    'workload_balancing', jsonb_build_object(
                        'enabled', true,
                        'max_assignments_per_day', 8,
                        'consider_deal_value', true
                    )
                ),
                jsonb_build_object(
                    'entity_types', jsonb_build_array('leads'),
                    'priority_levels', jsonb_build_array('high', 'medium'),
                    'value_threshold', 5000
                )
            ) ON CONFLICT (id) DO NOTHING;
            
        END IF;
    END IF;
END $$;

-- =====================================================  
-- UPDATE TEMPLATE LATEST VERSIONS
-- =====================================================

-- Ensure latest_version is correct for all templates
UPDATE automation_templates SET 
    latest_version = (
        SELECT MAX(version) 
        FROM automation_template_versions 
        WHERE template_id = automation_templates.id
    ),
    updated_at = NOW();

-- =====================================================
-- VALIDATION
-- =====================================================

DO $$
DECLARE
    template_count INTEGER;
    version_count INTEGER;
    automation_count INTEGER;
BEGIN
    -- Validate seed data was inserted correctly
    SELECT COUNT(*) INTO template_count FROM automation_templates;
    SELECT COUNT(*) INTO version_count FROM automation_template_versions;
    SELECT COUNT(*) INTO automation_count FROM automations WHERE created_by = 'system';
    
    RAISE NOTICE 'Seed data inserted successfully:';
    RAISE NOTICE '  - Templates: %', template_count;
    RAISE NOTICE '  - Template versions: %', version_count;
    RAISE NOTICE '  - Demo automations: %', automation_count;
    
    -- Validate JSON schemas are valid JSON
    IF EXISTS (
        SELECT 1 FROM automation_template_versions 
        WHERE config_schema::TEXT = 'null' OR filter_schema::TEXT = 'null'
    ) THEN
        RAISE EXCEPTION 'Invalid JSON schema detected';
    END IF;
    
    -- Validate foreign key relationships
    IF EXISTS (
        SELECT 1 FROM automation_template_versions v
        LEFT JOIN automation_templates t ON t.id = v.template_id
        WHERE t.id IS NULL
    ) THEN
        RAISE EXCEPTION 'Orphaned template versions detected';
    END IF;
    
    RAISE NOTICE 'All validations passed successfully';
END $$;