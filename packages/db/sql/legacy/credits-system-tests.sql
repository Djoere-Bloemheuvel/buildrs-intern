-- Credits System Test Suite
-- Run these tests after deploying the credits system to validate functionality

set search_path = public;

-- Test data setup
do $$
declare
  v_test_client_id uuid;
  v_test_user_id text := 'test-user-123';
  v_result jsonb;
begin
  -- Create test client if not exists
  insert into clients (id, company_name, domain, owner_user_id, created_at)
  values ('11111111-1111-1111-1111-111111111111', 'Test Company', 'test.com', v_test_user_id, now())
  on conflict (id) do update set company_name = excluded.company_name;
  
  -- Create test user if not exists
  insert into users (id, active_client_id, created_at)
  values (v_test_user_id, '11111111-1111-1111-1111-111111111111', now())
  on conflict (id) do update set active_client_id = excluded.active_client_id;
  
  raise notice 'Test data setup complete';
end$$;

-- Test 1: Basic credit addition
do $$
declare
  v_result jsonb;
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
begin
  raise notice 'TEST 1: Basic credit addition';
  
  -- Add email credits
  select add_credits(
    v_client_id,
    'email',
    100,
    'test_initial_credits',
    'test-corr-1',
    'test-user-123'
  ) into v_result;
  
  assert (v_result->>'success')::boolean = true, 'Credit addition should succeed';
  assert (v_result->>'balance')::int = 100, 'Balance should be 100';
  assert (v_result->>'was_duplicate')::boolean = false, 'Should not be duplicate';
  
  raise notice 'TEST 1 PASSED: %', v_result;
end$$;

-- Test 2: Idempotency check
do $$
declare
  v_result jsonb;
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
begin
  raise notice 'TEST 2: Idempotency check';
  
  -- Try to add the same credits again with same correlation_id
  select add_credits(
    v_client_id,
    'email',
    100,
    'test_initial_credits',
    'test-corr-1',  -- Same correlation_id
    'test-user-123'
  ) into v_result;
  
  assert (v_result->>'success')::boolean = true, 'Should succeed but be duplicate';
  assert (v_result->>'balance')::int = 100, 'Balance should remain 100';
  assert (v_result->>'was_duplicate')::boolean = true, 'Should be duplicate';
  
  raise notice 'TEST 2 PASSED: %', v_result;
end$$;

-- Test 3: Credit consumption
do $$
declare
  v_result jsonb;
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
begin
  raise notice 'TEST 3: Credit consumption';
  
  -- Consume some email credits
  select consume_credits(
    v_client_id,
    'email',
    10,
    'test_consumption',
    'test_table',
    gen_random_uuid(),
    'test-consume-1',
    'test-user-123'
  ) into v_result;
  
  assert (v_result->>'success')::boolean = true, 'Credit consumption should succeed';
  assert (v_result->>'balance')::int = 90, 'Balance should be 90';
  assert (v_result->>'was_duplicate')::boolean = false, 'Should not be duplicate';
  
  raise notice 'TEST 3 PASSED: %', v_result;
end$$;

-- Test 4: Insufficient credits error
do $$
declare
  v_result jsonb;
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
  v_error_caught boolean := false;
begin
  raise notice 'TEST 4: Insufficient credits error';
  
  begin
    -- Try to consume more credits than available
    select consume_credits(
      v_client_id,
      'email',
      1000, -- More than the 90 available
      'test_insufficient',
      'test_table',
      gen_random_uuid(),
      'test-insufficient-1',
      'test-user-123'
    ) into v_result;
  exception
    when others then
      v_error_caught := true;
      assert sqlstate = 'CRDT004', 'Should raise CRDT004 error code';
      assert sqlerrm like '%Insufficient%credits%', 'Error message should mention insufficient credits';
  end;
  
  assert v_error_caught = true, 'Should have caught insufficient credits error';
  
  raise notice 'TEST 4 PASSED: Insufficient credits error caught correctly';
end$$;

-- Test 5: RPC functions
do $$
declare
  v_balances record;
  v_count int;
begin
  raise notice 'TEST 5: RPC functions';
  
  -- Test get_my_credit_balances (this requires proper auth context in real usage)
  -- For testing, we'll check the function exists and can be called
  perform get_my_credit_balances();
  
  -- Test credit_system_health_check
  perform credit_system_health_check();
  
  raise notice 'TEST 5 PASSED: RPC functions callable';
end$$;

-- Test 6: Trigger functionality (campaign contacts)
do $$
declare
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
  v_campaign_id uuid;
  v_contact_id uuid;
  v_balance_before int;
  v_balance_after int;
begin
  raise notice 'TEST 6: Campaign contact trigger';
  
  -- First, add some more email credits to ensure we have enough
  perform add_credits(
    v_client_id,
    'email',
    10,
    'test_trigger_prep',
    'test-prep-1',
    'test-user-123'
  );
  
  -- Get current balance
  select balance into v_balance_before
  from client_credit_balances
  where client_id = v_client_id and credit_type = 'email';
  
  -- Create test campaign and contact
  insert into campaigns (id, client_id, name, created_at)
  values (gen_random_uuid(), v_client_id, 'Test Campaign', now())
  returning id into v_campaign_id;
  
  insert into contacts (id, client_id, first_name, email, created_at)
  values (gen_random_uuid(), v_client_id, 'Test', 'test@example.com', now())
  returning id into v_contact_id;
  
  -- Add contact to campaign (should trigger email credit deduction)
  insert into campaign_contacts (client_id, campaign_id, contact_id, created_at)
  values (v_client_id, v_campaign_id, v_contact_id, now());
  
  -- Check balance after
  select balance into v_balance_after
  from client_credit_balances
  where client_id = v_client_id and credit_type = 'email';
  
  assert v_balance_after = v_balance_before - 2, 
    format('Balance should decrease by 2, was %s, now %s', v_balance_before, v_balance_after);
  
  raise notice 'TEST 6 PASSED: Campaign contact trigger worked. Balance: % -> %', v_balance_before, v_balance_after;
end$$;

-- Test 7: Lead conversion trigger
do $$
declare
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
  v_lead_id uuid;
  v_contact_id uuid;
  v_balance_before int;
  v_balance_after int;
begin
  raise notice 'TEST 7: Lead conversion trigger';
  
  -- Add lead conversion credits
  perform add_credits(
    v_client_id,
    'lead_conversion',
    5,
    'test_lead_conversion_prep',
    'test-lead-prep-1',
    'test-user-123'
  );
  
  -- Get current balance
  select coalesce(balance, 0) into v_balance_before
  from client_credit_balances
  where client_id = v_client_id and credit_type = 'lead_conversion';
  
  -- Create test lead
  insert into leads (id, client_id, first_name, email, created_at)
  values (gen_random_uuid(), v_client_id, 'Lead Test', 'lead@example.com', now())
  returning id into v_lead_id;
  
  -- Convert lead to contact (should trigger lead conversion credit deduction)
  insert into contacts (id, client_id, first_name, email, lead_id, created_at)
  values (gen_random_uuid(), v_client_id, 'Converted Lead', 'lead@example.com', v_lead_id, now())
  returning id into v_contact_id;
  
  -- Check balance after
  select balance into v_balance_after
  from client_credit_balances
  where client_id = v_client_id and credit_type = 'lead_conversion';
  
  assert v_balance_after = v_balance_before - 1, 
    format('Balance should decrease by 1, was %s, now %s', v_balance_before, v_balance_after);
  
  raise notice 'TEST 7 PASSED: Lead conversion trigger worked. Balance: % -> %', v_balance_before, v_balance_after;
end$$;

-- Test 8: Bulk operations
do $$
declare
  v_result jsonb;
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
begin
  raise notice 'TEST 8: Bulk operations';
  
  -- Test bulk_add_credits
  select bulk_add_credits(
    jsonb_build_array(
      jsonb_build_object(
        'client_id', v_client_id,
        'credit_type', 'email',
        'amount', 25,
        'reason', 'bulk_test_1'
      ),
      jsonb_build_object(
        'client_id', v_client_id,
        'credit_type', 'lead_conversion',
        'amount', 10,
        'reason', 'bulk_test_2'
      )
    )
  ) into v_result;
  
  assert (v_result->>'success_count')::int = 2, 'Should have 2 successful additions';
  assert (v_result->>'error_count')::int = 0, 'Should have 0 errors';
  
  raise notice 'TEST 8 PASSED: Bulk operations: %', v_result;
end$$;

-- Test 9: Credit history and usage stats
do $$
declare
  v_history_count int;
  v_stats record;
begin
  raise notice 'TEST 9: History and usage stats';
  
  -- Check that we have transaction history
  select count(*) into v_history_count
  from credit_ledger
  where client_id = '11111111-1111-1111-1111-111111111111'
    and deleted_at is null;
  
  assert v_history_count > 0, 'Should have credit transaction history';
  
  raise notice 'TEST 9 PASSED: Found % transactions in history', v_history_count;
end$$;

-- Test 10: Error handling validation
do $$
declare
  v_error_caught boolean := false;
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
begin
  raise notice 'TEST 10: Error handling validation';
  
  -- Test null client_id
  begin
    perform add_credits(
      null, -- null client_id
      'email',
      10,
      'test_null_client',
      null,
      'test-user-123'
    );
  exception
    when others then
      v_error_caught := true;
      assert sqlstate = 'CRDT001', 'Should raise CRDT001 for null client_id';
  end;
  
  assert v_error_caught = true, 'Should catch null client_id error';
  
  -- Reset for next test
  v_error_caught := false;
  
  -- Test negative amount
  begin
    perform add_credits(
      v_client_id,
      'email',
      -10, -- negative amount
      'test_negative',
      null,
      'test-user-123'
    );
  exception
    when others then
      v_error_caught := true;
      assert sqlstate = 'CRDT002', 'Should raise CRDT002 for negative amount';
  end;
  
  assert v_error_caught = true, 'Should catch negative amount error';
  
  raise notice 'TEST 10 PASSED: Error handling validation';
end$$;

-- Final health check
do $$
declare
  v_health jsonb;
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
begin
  raise notice 'FINAL: System health check';
  
  select credit_system_health_check() into v_health;
  
  raise notice 'SYSTEM HEALTH: %', v_health;
  
  -- Verify our test client has positive balances
  assert (
    select balance > 0 
    from client_credit_balances 
    where client_id = v_client_id and credit_type = 'email'
  ), 'Test client should have positive email balance';
  
  assert (
    select balance > 0 
    from client_credit_balances 
    where client_id = v_client_id and credit_type = 'lead_conversion'
  ), 'Test client should have positive lead_conversion balance';
  
  raise notice 'ALL TESTS PASSED! ✅';
end$$;

-- Cleanup (optional - uncomment to clean up test data)
/*
do $$
declare
  v_client_id uuid := '11111111-1111-1111-1111-111111111111';
begin
  -- Clean up test data
  delete from campaign_contacts where client_id = v_client_id;
  delete from campaigns where client_id = v_client_id;
  delete from contacts where client_id = v_client_id;
  delete from leads where client_id = v_client_id;
  delete from credit_ledger where client_id = v_client_id;
  delete from client_credit_balances where client_id = v_client_id;
  delete from users where id = 'test-user-123';
  delete from clients where id = v_client_id;
  
  raise notice 'Test data cleaned up';
end$$;
*/