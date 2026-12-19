create table if not exists public.contact_messages (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(btrim(name)) between 1 and 120),
    email text not null check (char_length(btrim(email)) between 3 and 254),
    subject text not null default '' check (char_length(subject) <= 200),
    message text not null check (char_length(btrim(message)) between 1 and 5000),
    created_at timestamptz not null default now()
);

create table if not exists public.quote_requests (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(btrim(name)) between 1 and 120),
    email text not null check (char_length(btrim(email)) between 3 and 254),
    company text not null check (char_length(btrim(company)) between 1 and 160),
    service text not null check (service in ('mobile', 'cloud', 'database', 'other')),
    details text not null default '' check (char_length(details) <= 5000),
    created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
alter table public.quote_requests enable row level security;

grant usage on schema public to anonymous;
revoke all privileges on table public.contact_messages from public, anonymous, authenticated;
revoke all privileges on table public.quote_requests from public, anonymous, authenticated;
grant insert on table public.contact_messages to anonymous;
grant insert on table public.quote_requests to anonymous;

drop policy if exists "Anonymous contact submissions" on public.contact_messages;
create policy "Anonymous contact submissions"
    on public.contact_messages
    for insert
    to anonymous
    with check (
        char_length(btrim(name)) between 1 and 120
        and char_length(btrim(email)) between 3 and 254
        and char_length(subject) <= 200
        and char_length(btrim(message)) between 1 and 5000
    );

drop policy if exists "Anonymous quote submissions" on public.quote_requests;
create policy "Anonymous quote submissions"
    on public.quote_requests
    for insert
    to anonymous
    with check (
        char_length(btrim(name)) between 1 and 120
        and char_length(btrim(email)) between 3 and 254
        and char_length(btrim(company)) between 1 and 160
        and service in ('mobile', 'cloud', 'database', 'other')
        and char_length(details) <= 5000
    );

create table if not exists public.site_visits (
    id uuid primary key default gen_random_uuid(),
    visitor_id uuid not null,
    page_path text not null check (char_length(page_path) between 1 and 512 and page_path like '/%'),
    user_agent text not null check (char_length(user_agent) between 1 and 1024),
    device_type text not null check (device_type in ('unknown', 'mobile', 'tablet', 'desktop')),
    visited_at timestamptz not null default now()
);

alter table public.site_visits
    add column if not exists user_agent text not null default '' check (char_length(user_agent) <= 1024);

alter table public.site_visits
    add column if not exists device_type text not null default 'unknown'
    check (device_type in ('unknown', 'mobile', 'tablet', 'desktop'));

alter table public.site_visits enable row level security;

revoke all privileges on table public.site_visits from public, anonymous, authenticated;
grant insert (visitor_id, page_path, user_agent, device_type) on table public.site_visits to anonymous;

drop policy if exists "Anonymous website visit submissions" on public.site_visits;
create policy "Anonymous website visit submissions"
    on public.site_visits
    for insert
    to anonymous
    with check (
        visitor_id is not null
        and char_length(page_path) between 1 and 512
        and page_path like '/%'
        and char_length(user_agent) between 1 and 1024
        and device_type in ('mobile', 'tablet', 'desktop')
    );

create table if not exists public.site_visit_locations (
    id uuid primary key default gen_random_uuid(),
    visitor_id uuid not null,
    page_path text not null check (char_length(page_path) between 1 and 512 and page_path like '/%'),
    latitude numeric(5, 2) not null check (latitude between -90 and 90),
    longitude numeric(6, 2) not null check (longitude between -180 and 180),
    collected_at timestamptz not null default now()
);

alter table public.site_visit_locations enable row level security;

revoke all privileges on table public.site_visit_locations from public, anonymous, authenticated;
grant insert (visitor_id, page_path, latitude, longitude) on public.site_visit_locations to anonymous;

drop policy if exists "Anonymous approximate location submissions" on public.site_visit_locations;
create policy "Anonymous approximate location submissions"
    on public.site_visit_locations
    for insert
    to anonymous
    with check (
        visitor_id is not null
        and char_length(page_path) between 1 and 512
        and page_path like '/%'
        and latitude between -90 and 90
        and longitude between -180 and 180
    );
