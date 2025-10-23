-- =====================================================
-- COMPLETE SUPABASE SETUP - RLS POLICIES & TRIGGERS
-- =====================================================

-- Enable Row Level Security on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE propositions ENABLE ROW LEVEL SECURITY;
ALTER TABLE communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- PROFILES POLICIES
-- =====================================================

CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT WITH CHECK (user_id = auth.uid());

-- =====================================================
-- USER CLIENTS POLICIES
-- =====================================================

CREATE POLICY "Users can view own memberships" ON user_clients
    FOR SELECT USING (user_id = auth.uid());

-- =====================================================
-- CLIENTS POLICIES
-- =====================================================

CREATE POLICY "Users can view clients via membership" ON clients
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = clients.id
        )
    );

CREATE POLICY "Users can update clients via membership" ON clients
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = clients.id
            AND uc.role IN ('owner', 'admin')
        )
    );

-- =====================================================
-- PIPELINES POLICIES
-- =====================================================

CREATE POLICY "Users can view pipelines via client membership" ON pipelines
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = pipelines.client_id
        )
    );

CREATE POLICY "Users can insert pipelines via client membership" ON pipelines
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = pipelines.client_id
        )
    );

CREATE POLICY "Users can update pipelines via client membership" ON pipelines
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = pipelines.client_id
        )
    );

CREATE POLICY "Users can delete pipelines via client membership" ON pipelines
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = pipelines.client_id
            AND uc.role IN ('owner', 'admin')
        )
    );

-- =====================================================
-- PIPELINE STAGES POLICIES
-- =====================================================

CREATE POLICY "Users can view pipeline stages via client membership" ON pipeline_stages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM pipelines p 
            JOIN user_clients uc ON uc.client_id = p.client_id
            WHERE uc.user_id = auth.uid() 
            AND p.id = pipeline_stages.pipeline_id
        )
    );

CREATE POLICY "Users can insert pipeline stages via client membership" ON pipeline_stages
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM pipelines p 
            JOIN user_clients uc ON uc.client_id = p.client_id
            WHERE uc.user_id = auth.uid() 
            AND p.id = pipeline_stages.pipeline_id
        )
    );

CREATE POLICY "Users can update pipeline stages via client membership" ON pipeline_stages
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM pipelines p 
            JOIN user_clients uc ON uc.client_id = p.client_id
            WHERE uc.user_id = auth.uid() 
            AND p.id = pipeline_stages.pipeline_id
        )
    );

CREATE POLICY "Users can delete pipeline stages via client membership" ON pipeline_stages
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM pipelines p 
            JOIN user_clients uc ON uc.client_id = p.client_id
            WHERE uc.user_id = auth.uid() 
            AND p.id = pipeline_stages.pipeline_id
            AND uc.role IN ('owner', 'admin')
        )
    );

-- =====================================================
-- DEALS POLICIES
-- =====================================================

CREATE POLICY "Users can view deals via client membership" ON deals
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = deals.client_id
        )
    );

CREATE POLICY "Users can insert deals via client membership" ON deals
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = deals.client_id
        )
    );

CREATE POLICY "Users can update deals via client membership" ON deals
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = deals.client_id
        )
    );

CREATE POLICY "Users can delete deals via client membership" ON deals
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = deals.client_id
        )
    );

-- =====================================================
-- COMPANIES POLICIES
-- =====================================================

CREATE POLICY "Users can view companies via client membership" ON companies
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = companies.client_id
        )
    );

CREATE POLICY "Users can insert companies via client membership" ON companies
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = companies.client_id
        )
    );

CREATE POLICY "Users can update companies via client membership" ON companies
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = companies.client_id
        )
    );

CREATE POLICY "Users can delete companies via client membership" ON companies
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = companies.client_id
        )
    );

-- =====================================================
-- CONTACTS POLICIES
-- =====================================================

CREATE POLICY "Users can view contacts via client membership" ON contacts
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = contacts.client_id
        )
    );

CREATE POLICY "Users can insert contacts via client membership" ON contacts
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = contacts.client_id
        )
    );

CREATE POLICY "Users can update contacts via client membership" ON contacts
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = contacts.client_id
        )
    );

CREATE POLICY "Users can delete contacts via client membership" ON contacts
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = contacts.client_id
        )
    );

-- =====================================================
-- LEADS POLICIES
-- =====================================================

CREATE POLICY "Users can view leads via client membership" ON leads
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = leads.client_id
        )
    );

CREATE POLICY "Users can insert leads via client membership" ON leads
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = leads.client_id
        )
    );

CREATE POLICY "Users can update leads via client membership" ON leads
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = leads.client_id
        )
    );

CREATE POLICY "Users can delete leads via client membership" ON leads
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = leads.client_id
        )
    );

-- =====================================================
-- CAMPAIGNS POLICIES
-- =====================================================

CREATE POLICY "Users can view campaigns via client membership" ON campaigns
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = campaigns.client_id
        )
    );

CREATE POLICY "Users can insert campaigns via client membership" ON campaigns
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = campaigns.client_id
        )
    );

CREATE POLICY "Users can update campaigns via client membership" ON campaigns
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = campaigns.client_id
        )
    );

CREATE POLICY "Users can delete campaigns via client membership" ON campaigns
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = campaigns.client_id
        )
    );

-- =====================================================
-- COMMUNICATIONS POLICIES
-- =====================================================

CREATE POLICY "Users can view communications via client membership" ON communications
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = communications.client_id
        )
    );

CREATE POLICY "Users can insert communications via client membership" ON communications
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = communications.client_id
        )
    );

CREATE POLICY "Users can update communications via client membership" ON communications
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = communications.client_id
        )
    );

CREATE POLICY "Users can delete communications via client membership" ON communications
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = communications.client_id
        )
    );

-- =====================================================
-- PROPOSITIONS POLICIES
-- =====================================================

CREATE POLICY "Users can view propositions via client membership" ON propositions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = propositions.client_id
        )
    );

CREATE POLICY "Users can insert propositions via client membership" ON propositions
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = propositions.client_id
        )
    );

CREATE POLICY "Users can update propositions via client membership" ON propositions
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = propositions.client_id
        )
    );

CREATE POLICY "Users can delete propositions via client membership" ON propositions
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = propositions.client_id
        )
    );

-- =====================================================
-- PAYMENTS POLICIES
-- =====================================================

CREATE POLICY "Users can view payments via client membership" ON payments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = payments.client_id
        )
    );

CREATE POLICY "Users can insert payments via client membership" ON payments
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = payments.client_id
        )
    );

CREATE POLICY "Users can update payments via client membership" ON payments
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = payments.client_id
        )
    );

CREATE POLICY "Users can delete payments via client membership" ON payments
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_clients uc 
            WHERE uc.user_id = auth.uid() 
            AND uc.client_id = payments.client_id
        )
    );

-- =====================================================
-- CAMPAIGN CONTACTS POLICIES
-- =====================================================

CREATE POLICY "Users can view campaign contacts via client membership" ON campaign_contacts
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM campaigns c
            JOIN user_clients uc ON uc.client_id = c.client_id
            WHERE uc.user_id = auth.uid() 
            AND c.id = campaign_contacts.campaign_id
        )
    );

CREATE POLICY "Users can insert campaign contacts via client membership" ON campaign_contacts
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM campaigns c
            JOIN user_clients uc ON uc.client_id = c.client_id
            WHERE uc.user_id = auth.uid() 
            AND c.id = campaign_contacts.campaign_id
        )
    );

CREATE POLICY "Users can update campaign contacts via client membership" ON campaign_contacts
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM campaigns c
            JOIN user_clients uc ON uc.client_id = c.client_id
            WHERE uc.user_id = auth.uid() 
            AND c.id = campaign_contacts.campaign_id
        )
    );

CREATE POLICY "Users can delete campaign contacts via client membership" ON campaign_contacts
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM campaigns c
            JOIN user_clients uc ON uc.client_id = c.client_id
            WHERE uc.user_id = auth.uid() 
            AND c.id = campaign_contacts.campaign_id
        )
    );

-- =====================================================
-- NEW USER BOOTSTRAP TRIGGER
-- =====================================================

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert profile for new user with name from metadata
    INSERT INTO public.profiles (user_id, full_name, created_at)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        NOW()
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW 
    EXECUTE FUNCTION handle_new_user();

-- =====================================================
-- SETUP COMPLETE!
-- =====================================================