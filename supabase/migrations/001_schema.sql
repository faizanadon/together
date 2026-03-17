-- =========================================================
-- Together.pk – Full Database Schema
-- Run this in Supabase SQL Editor
-- =========================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- =========================================================
-- PROFILES (extends Supabase auth.users)
-- =========================================================

create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  full_name       text,
  email           text,
  phone_number    text,
  auth_provider   text not null default 'email'
                  check (auth_provider in ('email', 'google', 'phone')),
  role            text not null default 'participant'
                  check (role in ('participant', 'admin')),
  whatsapp_verified boolean not null default false,
  email_verified  boolean not null default false,
  google_linked   boolean not null default false,
  notifications_enabled boolean not null default true,
  push_token      text,
  avatar_url      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- ─── Profiles RLS ─────────────────────────────────────────

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_select_admin"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles_update_admin"
  on public.profiles for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- ─── Auto-create profile on signup ────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  provider text;
  name_val text;
  phone_val text;
  email_val text;
begin
  if new.phone is not null and new.email is null then
    provider := 'phone';
    phone_val := new.phone;
    email_val := null;
  elsif new.app_metadata->>'provider' = 'google' then
    provider := 'google';
    email_val := new.email;
    phone_val := null;
  else
    provider := 'email';
    email_val := new.email;
    phone_val := null;
  end if;

  name_val := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    split_part(coalesce(new.email, ''), '@', 1),
    'User'
  );

  insert into public.profiles (
    id, full_name, email, phone_number,
    auth_provider, role,
    email_verified, whatsapp_verified, google_linked,
    created_at, updated_at
  ) values (
    new.id,
    name_val,
    email_val,
    phone_val,
    provider,
    'participant',
    coalesce(new.email_confirmed_at is not null, false),
    case when provider = 'phone' then true else false end,
    case when provider = 'google' then true else false end,
    now(),
    now()
  )
  on conflict (id) do update set
    full_name      = excluded.full_name,
    email          = coalesce(excluded.email, profiles.email),
    phone_number   = coalesce(excluded.phone_number, profiles.phone_number),
    email_verified = coalesce(new.email_confirmed_at is not null, profiles.email_verified),
    google_linked  = case when provider = 'google' then true else profiles.google_linked end,
    updated_at     = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- EVENTS
-- =========================================================

create table if not exists public.events (
  id                      uuid primary key default uuid_generate_v4(),
  title                   text not null,
  subtitle                text,
  description             text not null,
  speaker_name            text not null,
  event_date              date not null,
  start_time              time not null,
  end_time                time not null,
  location                text,
  online_link             text,
  cover_image             text,
  max_seats               integer check (max_seats > 0),
  registration_deadline   date,
  status                  text not null default 'draft'
                          check (status in ('draft', 'published', 'closed')),
  created_by              uuid references public.profiles(id) on delete set null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  constraint either_location_or_link
    check (location is not null or online_link is not null)
);

alter table public.events enable row level security;

create policy "events_select_published"
  on public.events for select
  using (
    status = 'published'
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "events_admin_all"
  on public.events for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- =========================================================
-- REGISTRATIONS
-- =========================================================

create table if not exists public.registrations (
  id                    uuid primary key default uuid_generate_v4(),
  user_id               uuid not null references public.profiles(id) on delete cascade,
  event_id              uuid not null references public.events(id) on delete cascade,
  registration_status   text not null default 'confirmed'
                        check (registration_status in ('confirmed', 'cancelled', 'waitlisted')),
  created_at            timestamptz not null default now(),
  unique (user_id, event_id)
);

alter table public.registrations enable row level security;

create policy "registrations_select_own"
  on public.registrations for select
  using (auth.uid() = user_id);

create policy "registrations_select_admin"
  on public.registrations for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "registrations_insert"
  on public.registrations for insert
  with check (auth.uid() = user_id);

create policy "registrations_update_own"
  on public.registrations for update
  using (auth.uid() = user_id);

-- =========================================================
-- NOTIFICATIONS
-- =========================================================

create table if not exists public.notifications (
  id              uuid primary key default uuid_generate_v4(),
  title           text not null,
  body            text not null,
  target_type     text not null
                  check (target_type in ('all', 'participants', 'event_registrants')),
  target_event_id uuid references public.events(id) on delete set null,
  sent_by         uuid references public.profiles(id) on delete set null,
  sent_at         timestamptz not null default now()
);

alter table public.notifications enable row level security;

create policy "notifications_admin_all"
  on public.notifications for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- =========================================================
-- ADMIN ASSIGNMENTS
-- =========================================================

create table if not exists public.admin_assignments (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now()
);

alter table public.admin_assignments enable row level security;

create policy "admin_assignments_admin_all"
  on public.admin_assignments for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- =========================================================
-- UPDATED_AT TRIGGERS
-- =========================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- =========================================================
-- INDEXES
-- =========================================================

create index if not exists idx_events_status        on public.events(status);
create index if not exists idx_events_event_date    on public.events(event_date);
create index if not exists idx_events_created_by    on public.events(created_by);
create index if not exists idx_regs_user_id         on public.registrations(user_id);
create index if not exists idx_regs_event_id        on public.registrations(event_id);
create index if not exists idx_notifs_sent_at       on public.notifications(sent_at desc);
create index if not exists idx_profiles_role        on public.profiles(role);

-- =========================================================
-- SEED DATA
-- =========================================================

insert into public.events (
  title, subtitle, description, speaker_name,
  event_date, start_time, end_time,
  location, online_link, max_seats, status, created_by
) values
(
  'High-Ticket Closing Masterclass',
  'Learn the psychology behind closing premium deals',
  'This intensive masterclass covers the fundamentals of high-ticket closing — from understanding buyer psychology to handling objections and sealing deals worth PKR 100,000+. Whether you are new to sales or looking to level up, this session will give you actionable frameworks used by Pakistan''s top closers.',
  'Ahmed Raza Khan',
  (current_date + interval '10 days')::date,
  '18:00', '21:00',
  'Expo Centre, Lahore', null,
  50, 'published', null
),
(
  'The Sales Mindset Summit',
  'Rewire your brain for elite performance',
  'Success in high-ticket sales starts in the mind. Join us for a half-day summit that will challenge your beliefs, destroy limiting patterns, and install the mindset framework used by six-figure closers worldwide. This is not theory — this is a transformation workshop.',
  'Sara Malik',
  (current_date + interval '18 days')::date,
  '10:00', '14:00',
  null, 'https://meet.google.com/together-pk-summit',
  100, 'published', null
),
(
  'Objection Handling Workshop',
  'Turn every "no" into a "yes"',
  'Objections are not roadblocks — they are opportunities. In this hands-on workshop, you will practice real objection scenarios live, learn proven rebuttals, and leave with a personalized objection-handling playbook tailored to your sales niche.',
  'Usman Tariq',
  (current_date + interval '25 days')::date,
  '19:00', '22:00',
  'The Hive Co-working, Karachi', null,
  30, 'published', null
),
(
  'Advanced Closer Certification',
  'Become a certified high-ticket closer',
  'Our flagship 3-day intensive certification program for serious sales professionals. You will learn advanced influence techniques, premium proposal writing, and close high-ticket deals with confidence. Certification issued upon completion.',
  'Ahmed Raza Khan',
  (current_date + interval '40 days')::date,
  '09:00', '17:00',
  'PC Hotel, Islamabad', null,
  20, 'draft', null
)
on conflict do nothing;