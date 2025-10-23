-- Enhanced Credits System with improved error handling, logging, and performance
set search_path = public;

-- 1) Types
do $$
begin
  if not exists (select 1 from pg_type where typname = 'credit_type') then
    create type credit_type as enum ('lead_conversion', 'email');
  end if;
end$$;

-- 2) Enhanced Tables with audit trail
create table if not exists client_credit_balances (
  client_id uuid not null references clients(id) on delete cascade,
  credit_type credit_type not null,
  balance int not null default 0 check (balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text,
  updated_by text,
  primary key (client_id, credit_type)
);

create table if not exists credit_ledger (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  client_id uuid not null references clients(id) on delete cascade,
  credit_type credit_type not null,
  delta int not null check (delta <> 0),
  reason text not null,
  reference_table text,
  reference_id uuid,
  correlation_id text, -- voor idempotentie
  performed_by text,   -- user id (text in jouw schema)
  metadata jsonb default '{}'::jsonb,
  deleted_at timestamptz, -- soft delete support
  balance_after int not null default 0 -- snapshot van balance na deze transactie
);

-- 3) Enhanced Indexes for better performance
create unique index if not exists ux_ledger_corr
  on credit_ledger (client_id, credit_type, correlation_id)
  where correlation_id is not null and deleted_at is null;

create index if not exists idx_ledger_client_type_created
  on credit_ledger (client_id, credit_type, created_at desc)
  where deleted_at is null;

-- New composite index for balance queries
create index if not exists idx_balances_client_type_updated
  on client_credit_balances (client_id, credit_type, updated_at desc);

-- Index for audit queries
create index if not exists idx_ledger_performed_by_created
  on credit_ledger (performed_by, created_at desc)
  where deleted_at is null;

-- 4) Enhanced helper function with logging
create or replace function ensure_credit_balance_row(p_client_id uuid, p_type credit_type, p_performed_by text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into client_credit_balances(client_id, credit_type, balance, created_by)
  values (p_client_id, p_type, 0, p_performed_by)
  on conflict (client_id, credit_type) do nothing;
  
  -- Log creation if new row was inserted
  if found then
    raise log 'Created new credit balance row: client_id=%, type=%, performed_by=%', 
      p_client_id, p_type, coalesce(p_performed_by, 'system');
  end if;
end;
$$;

-- 5) Enhanced add_credits with better error handling and logging
create or replace function add_credits(
  p_client_id uuid,
  p_type credit_type,
  p_amount int,
  p_reason text,
  p_correlation_id text default null,
  p_performed_by text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance int;
  v_exists boolean;
  v_result jsonb;
begin
  -- Enhanced validation
  if p_client_id is null then
    raise exception using
      errcode = 'CRDT001',
      message = 'client_id cannot be null';
  end if;
  
  if p_amount <= 0 then
    raise exception using
      errcode = 'CRDT002',  
      message = 'amount must be > 0, got: %',
      detail = p_amount::text;
  end if;

  if p_reason is null or trim(p_reason) = '' then
    raise exception using
      errcode = 'CRDT003',
      message = 'reason cannot be empty';
  end if;

  perform ensure_credit_balance_row(p_client_id, p_type, p_performed_by);

  -- Serialize op (client_id, credit_type)
  perform 1 from client_credit_balances
   where client_id = p_client_id and credit_type = p_type
   for update;

  -- Idempotentie check met betere logging
  if p_correlation_id is not null then
    select exists(
      select 1 from credit_ledger
      where client_id = p_client_id 
        and credit_type = p_type 
        and correlation_id = p_correlation_id
        and deleted_at is null
    ) into v_exists;

    if v_exists then
      select balance into v_balance
      from client_credit_balances
      where client_id = p_client_id and credit_type = p_type;
      
      raise log 'Idempotent add_credits call: client_id=%, type=%, correlation_id=%, current_balance=%', 
        p_client_id, p_type, p_correlation_id, v_balance;
      
      return jsonb_build_object(
        'success', true,
        'balance', v_balance,
        'was_duplicate', true,
        'correlation_id', p_correlation_id
      );
    end if;
  end if;

  -- Add credits with enhanced logging
  insert into credit_ledger(
    client_id, credit_type, delta, reason, reference_table, reference_id, 
    correlation_id, performed_by, metadata, balance_after
  )
  select p_client_id, p_type, p_amount, p_reason, null, null, 
         p_correlation_id, p_performed_by, p_metadata, balance + p_amount
  from client_credit_balances
  where client_id = p_client_id and credit_type = p_type;

  update client_credit_balances
  set balance = balance + p_amount, 
      updated_at = now(),
      updated_by = p_performed_by
  where client_id = p_client_id and credit_type = p_type
  returning balance into v_balance;

  -- Structured logging
  raise log 'Credits added successfully: %', jsonb_build_object(
    'client_id', p_client_id,
    'credit_type', p_type,
    'amount', p_amount,
    'new_balance', v_balance,
    'reason', p_reason,
    'correlation_id', p_correlation_id,
    'performed_by', p_performed_by
  );

  return jsonb_build_object(
    'success', true,
    'balance', v_balance,
    'was_duplicate', false,
    'amount_added', p_amount
  );
end;
$$;

-- 6) Enhanced consume_credits with better error handling and detailed responses
create or replace function consume_credits(
  p_client_id uuid,
  p_type credit_type,
  p_amount int,
  p_reason text,
  p_reference_table text default null,
  p_reference_id uuid default null,
  p_correlation_id text default null,
  p_performed_by text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance int;
  v_exists boolean;
  v_result jsonb;
begin
  -- Enhanced validation with custom error codes
  if p_client_id is null then
    raise exception using
      errcode = 'CRDT001',
      message = 'client_id cannot be null';
  end if;
  
  if p_amount <= 0 then
    raise exception using
      errcode = 'CRDT002',
      message = 'amount must be > 0, got: %',
      detail = p_amount::text;
  end if;

  if p_reason is null or trim(p_reason) = '' then
    raise exception using
      errcode = 'CRDT003',
      message = 'reason cannot be empty';
  end if;

  perform ensure_credit_balance_row(p_client_id, p_type, p_performed_by);

  -- Serialize op (client_id, credit_type)
  perform 1 from client_credit_balances
   where client_id = p_client_id and credit_type = p_type
   for update;

  -- Idempotentie check
  if p_correlation_id is not null then
    select exists(
      select 1 from credit_ledger
      where client_id = p_client_id 
        and credit_type = p_type 
        and correlation_id = p_correlation_id
        and deleted_at is null
    ) into v_exists;

    if v_exists then
      select balance into v_balance
      from client_credit_balances
      where client_id = p_client_id and credit_type = p_type;
      
      raise log 'Idempotent consume_credits call: client_id=%, type=%, correlation_id=%, current_balance=%', 
        p_client_id, p_type, p_correlation_id, v_balance;
      
      return jsonb_build_object(
        'success', true,
        'balance', v_balance,
        'was_duplicate', true,
        'correlation_id', p_correlation_id
      );
    end if;
  end if;

  -- Balance check with detailed error
  select balance into v_balance
  from client_credit_balances
  where client_id = p_client_id and credit_type = p_type
  for update;

  if v_balance < p_amount then
    raise exception using
      errcode = 'CRDT004',
      message = 'Insufficient % credits: have %, need %',
      detail = format('type=%s,available=%s,requested=%s,client_id=%s', 
                     p_type, v_balance, p_amount, p_client_id);
  end if;

  -- Consume credits with balance snapshot
  insert into credit_ledger(
    client_id, credit_type, delta, reason, reference_table, reference_id, 
    correlation_id, performed_by, metadata, balance_after
  )
  values (
    p_client_id, p_type, -p_amount, p_reason, p_reference_table, p_reference_id, 
    p_correlation_id, p_performed_by, p_metadata, v_balance - p_amount
  );

  -- Update balance
  update client_credit_balances
  set balance = balance - p_amount, 
      updated_at = now(),
      updated_by = p_performed_by
  where client_id = p_client_id and credit_type = p_type
  returning balance into v_balance;

  -- Structured logging
  raise log 'Credits consumed successfully: %', jsonb_build_object(
    'client_id', p_client_id,
    'credit_type', p_type,
    'amount', p_amount,
    'new_balance', v_balance,
    'reason', p_reason,
    'reference_table', p_reference_table,
    'reference_id', p_reference_id,
    'correlation_id', p_correlation_id,
    'performed_by', p_performed_by
  );

  return jsonb_build_object(
    'success', true,
    'balance', v_balance,
    'was_duplicate', false,
    'amount_consumed', p_amount
  );
end;
$$;

-- 7) Enhanced trigger functions with better error handling
create or replace function trg_debit_email_for_campaign_contact()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_corr text;
  v_result jsonb;
begin
  -- Enhanced correlation ID
  v_corr := format('email_cc:%s:%s:%s:%s', 
                   new.client_id, new.campaign_id, new.contact_id, 
                   extract(epoch from now())::bigint);

  -- Use enhanced function with error handling
  begin
    select consume_credits(
      new.client_id,
      'email',
      2,
      'campaign_contact_add',
      'campaign_contacts',
      new.contact_id,
      v_corr,
      coalesce(auth.uid()::text, 'system'),
      jsonb_build_object('campaign_id', new.campaign_id, 'contact_id', new.contact_id)
    ) into v_result;
    
  exception
    when others then
      raise exception 'Failed to debit email credits for campaign contact: %', sqlerrm
        using hint = 'Check credit balance and try again';
  end;

  return new;
end;
$$;

create or replace function trg_debit_lead_conversion_on_contact()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_corr text;
  v_result jsonb;
begin
  if new.lead_id is not null then
    -- Enhanced correlation ID
    v_corr := format('leadconv:%s:%s:%s', 
                     new.client_id, new.lead_id, 
                     extract(epoch from now())::bigint);

    begin
      select consume_credits(
        new.client_id,
        'lead_conversion',
        1,
        'lead_to_contact',
        'leads',
        new.lead_id,
        v_corr,
        coalesce(auth.uid()::text, 'system'),
        jsonb_build_object('contact_id', new.id, 'lead_id', new.lead_id)
      ) into v_result;
      
    exception
      when others then
        raise exception 'Failed to debit lead conversion credits: %', sqlerrm
          using hint = 'Check credit balance and try again';
    end;
  end if;

  return new;
end;
$$;

-- Recreate triggers
drop trigger if exists before_campaign_contacts_debit on campaign_contacts;
create trigger before_campaign_contacts_debit
before insert on campaign_contacts
for each row execute function trg_debit_email_for_campaign_contact();

drop trigger if exists before_contacts_debit_lead on contacts;
create trigger before_contacts_debit_lead
before insert on contacts
for each row execute function trg_debit_lead_conversion_on_contact();

-- 8) Enhanced RPC Functions

-- Get current balances with additional metadata
create or replace function get_my_credit_balances()
returns table(
  credit_type credit_type, 
  balance int,
  last_updated timestamptz,
  last_activity timestamptz
)
language sql
stable
security invoker
set search_path = public
as $$
  select 
    b.credit_type, 
    b.balance,
    b.updated_at as last_updated,
    l.last_activity
  from users u
  join client_credit_balances b on b.client_id = u.active_client_id
  left join lateral (
    select max(created_at) as last_activity
    from credit_ledger 
    where client_id = b.client_id 
      and credit_type = b.credit_type
      and deleted_at is null
  ) l on true
  where u.id = auth.uid()::text
$$;

-- Get credit transaction history
create or replace function get_my_credit_history(
  p_credit_type credit_type default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table(
  id uuid,
  created_at timestamptz,
  credit_type credit_type,
  delta int,
  balance_after int,
  reason text,
  reference_table text,
  reference_id uuid,
  performed_by text,
  metadata jsonb
)
language sql
stable
security invoker
set search_path = public
as $$
  select 
    l.id,
    l.created_at,
    l.credit_type,
    l.delta,
    l.balance_after,
    l.reason,
    l.reference_table,
    l.reference_id,
    l.performed_by,
    l.metadata
  from users u
  join credit_ledger l on l.client_id = u.active_client_id
  where u.id = auth.uid()::text
    and l.deleted_at is null
    and (p_credit_type is null or l.credit_type = p_credit_type)
  order by l.created_at desc
  limit p_limit
  offset p_offset
$$;

-- Get credit usage statistics
create or replace function get_my_credit_usage_stats(
  p_days int default 30
)
returns table(
  credit_type credit_type,
  total_consumed int,
  total_added int,
  net_change int,
  transaction_count int,
  avg_daily_usage numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  select 
    l.credit_type,
    coalesce(sum(abs(l.delta)) filter (where l.delta < 0), 0)::int as total_consumed,
    coalesce(sum(l.delta) filter (where l.delta > 0), 0)::int as total_added,
    coalesce(sum(l.delta), 0)::int as net_change,
    count(*)::int as transaction_count,
    round(coalesce(sum(abs(l.delta)) filter (where l.delta < 0), 0) / greatest(p_days, 1), 2) as avg_daily_usage
  from users u
  join credit_ledger l on l.client_id = u.active_client_id
  where u.id = auth.uid()::text
    and l.deleted_at is null
    and l.created_at >= now() - (p_days || ' days')::interval
  group by l.credit_type
$$;

-- Bulk add credits (admin function)
create or replace function bulk_add_credits(
  p_credits jsonb -- Array of {client_id, credit_type, amount, reason}
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_record jsonb;
  v_result jsonb = '[]'::jsonb;
  v_success_count int = 0;
  v_error_count int = 0;
  v_item_result jsonb;
begin
  -- Process each credit addition
  for v_record in select * from jsonb_array_elements(p_credits)
  loop
    begin
      select add_credits(
        (v_record->>'client_id')::uuid,
        (v_record->>'credit_type')::credit_type,
        (v_record->>'amount')::int,
        coalesce(v_record->>'reason', 'bulk_add'),
        'bulk_' || gen_random_uuid()::text,
        coalesce(auth.uid()::text, 'system'),
        coalesce(v_record->'metadata', '{}'::jsonb)
      ) into v_item_result;
      
      v_success_count := v_success_count + 1;
      v_result := v_result || jsonb_build_object(
        'client_id', v_record->>'client_id',
        'success', true,
        'result', v_item_result
      );
      
    exception
      when others then
        v_error_count := v_error_count + 1;
        v_result := v_result || jsonb_build_object(
          'client_id', v_record->>'client_id',
          'success', false,
          'error', sqlerrm
        );
    end;
  end loop;

  return jsonb_build_object(
    'success_count', v_success_count,
    'error_count', v_error_count,
    'results', v_result
  );
end;
$$;

-- 9) Enhanced RLS policies
alter table client_credit_balances enable row level security;
alter table credit_ledger enable row level security;

-- More granular policies
drop policy if exists balances_owner_select on client_credit_balances;
create policy balances_owner_select on client_credit_balances
for select using (
  exists (
    select 1 from clients c
    where c.id = client_credit_balances.client_id
      and c.owner_user_id = auth.uid()::text
  )
);

drop policy if exists ledger_owner_select on credit_ledger;
create policy ledger_owner_select on credit_ledger
for select using (
  exists (
    select 1 from clients c
    where c.id = credit_ledger.client_id
      and c.owner_user_id = auth.uid()::text
  )
  and deleted_at is null
);

-- 10) Maintenance functions

-- Soft delete old ledger entries (for cleanup)
create or replace function cleanup_old_credit_ledger(
  p_days_old int default 365
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted_count int;
begin
  update credit_ledger 
  set deleted_at = now()
  where created_at < now() - (p_days_old || ' days')::interval
    and deleted_at is null;
    
  get diagnostics v_deleted_count = row_count;
  
  raise log 'Soft deleted % old credit ledger entries older than % days', 
    v_deleted_count, p_days_old;
    
  return v_deleted_count;
end;
$$;

-- Health check function
create or replace function credit_system_health_check()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total_clients_with_balances', (select count(distinct client_id) from client_credit_balances),
    'total_transactions', (select count(*) from credit_ledger where deleted_at is null),
    'total_balance_lead_conversion', (select coalesce(sum(balance), 0) from client_credit_balances where credit_type = 'lead_conversion'),
    'total_balance_email', (select coalesce(sum(balance), 0) from client_credit_balances where credit_type = 'email'),
    'transactions_last_24h', (select count(*) from credit_ledger where created_at > now() - interval '24 hours' and deleted_at is null),
    'negative_balances', (select count(*) from client_credit_balances where balance < 0),
    'last_check', now()
  )
$$;