create type public.vendor_listing_status as enum ('draft', 'pending_review', 'published', 'rejected', 'suspended');
create type public.inquiry_status as enum ('requested', 'responded', 'booked', 'completed', 'cancelled');
create type public.showcase_media_kind as enum ('photo', 'video');
create type public.showcase_review_status as enum ('pending_review', 'approved', 'rejected');
create type public.ad_campaign_status as enum ('draft', 'active', 'paused', 'ended');

create table public.vendor_profiles (
  id uuid primary key references public.profiles (id) on delete cascade,
  business_name text not null,
  slug text not null unique,
  description text not null default '',
  city text not null default 'Hyderabad',
  neighborhood text not null default '',
  listing_status public.vendor_listing_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vendor_services (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  category text not null,
  title text not null,
  description text not null default '',
  starting_price numeric(12, 2),
  price_unit text not null default 'per event',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vendor_services_price_nonnegative check (starting_price is null or starting_price >= 0)
);

create table public.vendor_media (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  service_id uuid references public.vendor_services (id) on delete set null,
  kind public.showcase_media_kind not null,
  storage_path text not null unique,
  alt_text text not null default '',
  position integer not null default 0,
  review_status public.showcase_review_status not null default 'pending_review',
  created_at timestamptz not null default now()
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete restrict,
  vendor_id uuid not null references public.vendor_profiles (id) on delete restrict,
  service_id uuid references public.vendor_services (id) on delete set null,
  event_type text not null,
  event_date date,
  guest_count integer,
  phone text not null,
  message text not null default '',
  status public.inquiry_status not null default 'requested',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint inquiries_guest_count_positive check (guest_count is null or guest_count > 0)
);

create table public.vendor_reviews (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null unique references public.inquiries (id) on delete restrict,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  vendor_id uuid not null references public.vendor_profiles (id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  title text not null default '',
  feedback text not null,
  is_published boolean not null default false,
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ad_campaigns (
  id uuid primary key default gen_random_uuid(),
  sponsor_name text not null,
  headline text not null,
  image_path text not null,
  destination_url text not null,
  placement text not null default 'top_banner' check (placement in ('top_banner', 'directory_banner')),
  status public.ad_campaign_status not null default 'draft',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ad_campaign_dates_valid check (ends_at is null or ends_at > starts_at),
  constraint ad_campaign_destination_http check (destination_url ~* '^https?://')
);

create index vendor_services_vendor_id_idx on public.vendor_services (vendor_id, is_active);
create index vendor_media_vendor_id_idx on public.vendor_media (vendor_id, review_status, position);
create index inquiries_vendor_id_idx on public.inquiries (vendor_id, status, created_at desc);
create index inquiries_customer_id_idx on public.inquiries (customer_id, created_at desc);
create index vendor_reviews_vendor_id_idx on public.vendor_reviews (vendor_id, is_published, created_at desc);
create index ad_campaigns_active_placement_idx on public.ad_campaigns (placement, starts_at, ends_at) where status = 'active';

create or replace function public.owns_vendor_profile(target_vendor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.vendor_profiles as vp
    where vp.id = target_vendor_id and vp.id = (select auth.uid())
  )
$$;

revoke all on function public.owns_vendor_profile(uuid) from public, anon;
grant execute on function public.owns_vendor_profile(uuid) to authenticated;

create or replace function public.protect_vendor_listing_moderation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.listing_status is distinct from old.listing_status
     and coalesce(auth.role(), current_user) not in ('service_role', 'postgres')
     and (select public.current_app_role()) is distinct from 'super_admin'::public.app_role
     and new.listing_status is distinct from 'pending_review'::public.vendor_listing_status then
    raise exception 'Only a super admin can change vendor listing status';
  end if;
  return new;
end;
$$;

create trigger protect_vendor_listing_moderation
  before update on public.vendor_profiles
  for each row execute function public.protect_vendor_listing_moderation();

create or replace function public.protect_showcase_media_moderation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.review_status is distinct from old.review_status
     and coalesce(auth.role(), current_user) not in ('service_role', 'postgres')
     and (select public.current_app_role()) is distinct from 'super_admin'::public.app_role then
    raise exception 'Only a super admin can moderate vendor media';
  end if;
  return new;
end;
$$;

create trigger protect_showcase_media_moderation
  before update on public.vendor_media
  for each row execute function public.protect_showcase_media_moderation();

alter table public.vendor_profiles enable row level security;
alter table public.vendor_services enable row level security;
alter table public.vendor_media enable row level security;
alter table public.inquiries enable row level security;
alter table public.vendor_reviews enable row level security;
alter table public.ad_campaigns enable row level security;

grant select on public.vendor_profiles, public.vendor_services, public.vendor_media, public.vendor_reviews, public.ad_campaigns to anon, authenticated;
grant insert, update on public.vendor_profiles, public.vendor_services, public.vendor_media to authenticated;
grant delete on public.vendor_services to authenticated;
grant select, insert on public.inquiries to authenticated;
grant update (status, updated_at) on public.inquiries to authenticated;
grant insert on public.vendor_reviews to authenticated;
grant update (is_published, moderation_note, updated_at) on public.vendor_reviews to authenticated;
grant insert, update, delete on public.ad_campaigns to authenticated;

create policy "Published vendor profiles are public"
  on public.vendor_profiles for select to anon, authenticated
  using (listing_status = 'published'
    or id = (select auth.uid())
    or (select public.current_app_role()) = 'super_admin');

create policy "Vendors create their own profile"
  on public.vendor_profiles for insert to authenticated
  with check (id = (select auth.uid())
    and (select public.current_app_role()) = 'vendor'
    and listing_status = 'draft');

create policy "Vendors and admins update vendor profiles"
  on public.vendor_profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.current_app_role()) = 'super_admin')
  with check (id = (select auth.uid()) or (select public.current_app_role()) = 'super_admin');

create policy "Active services on published vendor profiles are public"
  on public.vendor_services for select to anon, authenticated
  using ((is_active and exists (
      select 1 from public.vendor_profiles vp
      where vp.id = vendor_id and vp.listing_status = 'published'
    ))
    or (select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin');

create policy "Vendors create their own services"
  on public.vendor_services for insert to authenticated
  with check ((select public.owns_vendor_profile(vendor_id))
    and (select public.current_app_role()) = 'vendor');

create policy "Vendors and admins update services"
  on public.vendor_services for update to authenticated
  using ((select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin')
  with check ((select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin');

create policy "Vendors and admins delete services"
  on public.vendor_services for delete to authenticated
  using ((select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin');

create policy "Approved media for published vendors is public"
  on public.vendor_media for select to anon, authenticated
  using ((review_status = 'approved' and exists (
      select 1 from public.vendor_profiles vp
      where vp.id = vendor_id and vp.listing_status = 'published'
    ))
    or (select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin');

create policy "Vendors submit their own media for review"
  on public.vendor_media for insert to authenticated
  with check ((select public.owns_vendor_profile(vendor_id))
    and (select public.current_app_role()) = 'vendor'
    and review_status = 'pending_review');

create policy "Vendors and admins update showcase media"
  on public.vendor_media for update to authenticated
  using ((select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin')
  with check ((select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin');

create policy "Vendors and admins delete showcase media"
  on public.vendor_media for delete to authenticated
  using ((select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin');

create policy "Customers and their vendors can read inquiries"
  on public.inquiries for select to authenticated
  using (customer_id = (select auth.uid())
    or (select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin');

create policy "End users can contact published vendors"
  on public.inquiries for insert to authenticated
  with check (customer_id = (select auth.uid())
    and (select public.current_app_role()) = 'end_user'
    and exists (
      select 1 from public.vendor_profiles vp
      where vp.id = vendor_id and vp.listing_status = 'published'
    ));

create policy "Vendors and admins update inquiry status"
  on public.inquiries for update to authenticated
  using ((select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin')
  with check ((select public.owns_vendor_profile(vendor_id))
    or (select public.current_app_role()) = 'super_admin');

create policy "Published reviews and own review are readable"
  on public.vendor_reviews for select to anon, authenticated
  using (is_published
    or customer_id = (select auth.uid())
    or (select public.current_app_role()) = 'super_admin');

create policy "Customers may review completed inquiries once"
  on public.vendor_reviews for insert to authenticated
  with check (customer_id = (select auth.uid())
    and (select public.current_app_role()) = 'end_user'
    and is_published = false
    and exists (
      select 1 from public.inquiries i
      where i.id = inquiry_id
        and i.customer_id = (select auth.uid())
        and i.vendor_id = vendor_reviews.vendor_id
        and i.status = 'completed'
    ));

create policy "Admins moderate reviews"
  on public.vendor_reviews for update to authenticated
  using ((select public.current_app_role()) = 'super_admin')
  with check ((select public.current_app_role()) = 'super_admin');

create policy "Active campaigns are public"
  on public.ad_campaigns for select to anon, authenticated
  using (status = 'active'
    and starts_at <= now()
    and (ends_at is null or ends_at > now())
    or (select public.current_app_role()) = 'super_admin');

create policy "Super admins manage ad campaigns"
  on public.ad_campaigns for all to authenticated
  using ((select public.current_app_role()) = 'super_admin')
  with check ((select public.current_app_role()) = 'super_admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vendor-showcase',
  'vendor-showcase',
  true,
  null,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set public = excluded.public,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, allowed_mime_types)
values (
  'ad-banners',
  'ad-banners',
  true,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set public = excluded.public,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can read vendor showcase files"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'vendor-showcase');

create policy "Vendors upload files under their own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'vendor-showcase'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.current_app_role()) = 'vendor');

create policy "Vendors update and delete files under their own folder"
  on storage.objects for update to authenticated
  using (bucket_id = 'vendor-showcase'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.current_app_role()) = 'super_admin'))
  with check (bucket_id = 'vendor-showcase'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.current_app_role()) = 'super_admin'));

create policy "Vendors delete files under their own folder"
  on storage.objects for delete to authenticated
  using (bucket_id = 'vendor-showcase'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.current_app_role()) = 'super_admin'));

create policy "Public can read ad banner files"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'ad-banners');

create policy "Super admins manage ad banner files"
  on storage.objects for all to authenticated
  using (bucket_id = 'ad-banners'
    and (select public.current_app_role()) = 'super_admin')
  with check (bucket_id = 'ad-banners'
    and (select public.current_app_role()) = 'super_admin');
