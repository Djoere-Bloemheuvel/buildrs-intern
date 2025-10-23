-- Provisioning trigger for new Supabase Auth users
create or replace function public.handle_new_user_provisioning()
returns trigger
language plpgsql
security definer
as $$
declare
  v_client_id uuid;
begin
  -- Ensure profile exists
  insert into public.profiles (user_id, full_name, created_at)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), now())
  on conflict do nothing;

  -- Create default client and membership if missing
  select uc.client_id into v_client_id from public.user_clients uc where uc.user_id = new.id limit 1;
  if v_client_id is null then
    insert into public.clients (company_name) values ('My Company') returning id into v_client_id;
    insert into public.user_clients (user_id, client_id, role) values (new.id, v_client_id, 'owner');
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user_provisioning();

-- Distinct filter RPCs
create or replace function public.distinct_function_groups()
returns text[]
language sql
stable
as $$
  select coalesce(array_agg(val), '{}') from (
    select distinct trim(function_group) as val
    from available_leads
    where function_group is not null and trim(function_group) <> ''
    order by val
  ) t;
$$;

create or replace function public.distinct_industries()
returns text[]
language sql
stable
as $$
  select coalesce(array_agg(val), '{}') from (
    select distinct trim(company->>'industry') as val
    from available_leads
    where company->>'industry' is not null and trim(company->>'industry') <> ''
    order by val
  ) t;
$$;

create or replace function public.distinct_locations()
returns text[]
language sql
stable
as $$
  select coalesce(array_agg(val), '{}') from (
    select distinct trim(company->>'location') as val
    from available_leads
    where company->>'location' is not null and trim(company->>'location') <> ''
    order by val
  ) t;
$$;

-- Available leads RPCs
create or replace function public.get_available_leads(
  client_id uuid,
  q text default null,
  verified boolean default null,
  function_groups text[] default null,
  industries text[] default null,
  sub_industries text[] default null,
  locations text[] default null,
  company_size_min int default null,
  company_size_max int default null,
  sort_by text default 'created_at',
  direction text default 'desc',
  page int default 1,
  page_size int default 20
)
returns setof available_leads
language sql
stable
security invoker
as $$
  with base as (
    select al.*
    from available_leads al
    where (q is null or (
      al.full_name ilike '%'||q||'%' or
      al.email ilike '%'||q||'%' or
      al.company_name ilike '%'||q||'%'
    ))
    and (verified is null or al.verified = verified)
    and (function_groups is null or al.function_group = any(function_groups))
    and (industries is null or (al.company->>'industry') = any(industries))
    and (sub_industries is null or (al.company->>'sub_industry') = any(sub_industries))
    and (locations is null or (al.company->>'location') = any(locations))
    and (company_size_min is null or ((al.company->>'size')::int >= company_size_min))
    and (company_size_max is null or ((al.company->>'size')::int <= company_size_max))
  ),
  filtered as (
    select *
    from base b
    where not exists (
      select 1 from contacts c
      where c.email = b.email and c.client_id = client_id
    )
  )
  select *
  from filtered
  order by
    case when sort_by='created_at' and direction='asc' then created_at end asc,
    case when sort_by='created_at' and direction='desc' then created_at end desc,
    case when sort_by='full_name' and direction='asc' then full_name end asc,
    case when sort_by='full_name' and direction='desc' then full_name end desc
  offset greatest(page-1,0)*page_size
  limit page_size;
$$;

create or replace function public.count_available_leads(
  client_id uuid,
  q text default null,
  verified boolean default null,
  function_groups text[] default null,
  industries text[] default null,
  sub_industries text[] default null,
  locations text[] default null,
  company_size_min int default null,
  company_size_max int default null
)
returns table(total int)
language sql
stable
security invoker
as $$
  select count(*)::int as total
  from (
    select 1
    from available_leads al
    where (q is null or (
      al.full_name ilike '%'||q||'%' or
      al.email ilike '%'||q||'%' or
      al.company_name ilike '%'||q||'%'
    ))
    and (verified is null or al.verified = verified)
    and (function_groups is null or al.function_group = any(function_groups))
    and (industries is null or (al.company->>'industry') = any(industries))
    and (sub_industries is null or (al.company->>'sub_industry') = any(sub_industries))
    and (locations is null or (al.company->>'location') = any(locations))
    and (company_size_min is null or ((al.company->>'size')::int >= company_size_min))
    and (company_size_max is null or ((al.company->>'size')::int <= company_size_max))
    and not exists (
      select 1 from contacts c
      where c.email = al.email and c.client_id = client_id
    )
  ) s;
$$;



