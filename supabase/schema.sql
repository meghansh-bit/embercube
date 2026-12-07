-- EmberCube Store PostgreSQL / Supabase Reference Schema with Row Level Security
-- Ready for Supabase migration when hosted Postgres is attached.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  minecraft_username text not null default '',
  platform text not null default 'Java' check (platform in ('Java', 'Bedrock')),
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  name text not null unique check (name in ('Ranks', 'Crate Keys')),
  slug text not null unique check (slug in ('ranks', 'crate-keys')),
  description text not null,
  artwork_url text not null
);

create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  category text not null check (category in ('Ranks', 'Crate Keys')),
  short_description text not null,
  artwork_url text not null,
  artwork_theme text not null default 'custom',
  prefix_texture_url text,
  prefix_tag_text text,
  prefix_colors jsonb,
  price_30_days integer,
  original_price_30_days integer,
  price_lifetime integer not null,
  original_price_lifetime integer,
  durations_supported jsonb not null default '["Lifetime"]'::jsonb,
  gamemodes_supported jsonb not null default '["Lifesteal","Survival","Skyblock"]'::jsonb,
  perks jsonb not null default '[]'::jsonb,
  crate_rewards jsonb,
  enabled boolean not null default true,
  featured boolean not null default false,
  is_demo_data boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.bundles (
  id text primary key,
  name text not null,
  tagline text not null,
  description text not null,
  artwork_url text not null,
  included_items jsonb not null default '[]'::jsonb,
  original_price integer not null,
  bundle_price integer not null,
  enabled boolean not null default true,
  featured boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  invoice_number text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  minecraft_username text not null,
  platform text not null check (platform in ('Java', 'Bedrock')),
  email text not null,
  subtotal integer not null,
  discount_total integer not null default 0,
  total_amount integer not null,
  currency text not null default 'INR',
  payment_provider text not null,
  payment_method_label text not null,
  payment_status text not null check (payment_status in ('pending','awaiting_verification','paid','failed','refunded')),
  payment_reference text,
  payment_verified_at timestamptz,
  delivery_status text not null check (delivery_status in ('pending','queued','delivered','failed')),
  delivery_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  item_type text not null check (item_type in ('product', 'bundle')),
  product_id text references public.products(id) on delete set null,
  bundle_id text references public.bundles(id) on delete set null,
  name text not null,
  category_label text not null,
  duration text,
  gamemode text,
  unit_price integer not null,
  quantity integer not null check (quantity > 0),
  line_total integer not null
);

create table if not exists public.invoices (
  invoice_number text primary key,
  order_id text not null unique references public.orders(id) on delete cascade,
  customer_email text not null,
  minecraft_username text not null,
  platform text not null,
  subtotal integer not null,
  discount integer not null,
  total_paid integer not null,
  currency text not null default 'INR',
  payment_method text not null,
  payment_status text not null,
  issued_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  provider text not null,
  provider_transaction_id text,
  amount integer not null,
  currency text not null default 'INR',
  status text not null,
  raw_verification_payload jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  customer_email text not null,
  minecraft_username text not null,
  category text not null,
  subject text not null,
  status text not null check (status in ('Open','In Progress','Waiting for Customer','Resolved','Closed')),
  assigned_staff text,
  unread_by_admin boolean not null default true,
  unread_by_customer boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id text primary key,
  ticket_id text not null references public.support_tickets(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer', 'admin')),
  sender_name text not null,
  body text not null,
  attachment_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  server_name text not null,
  server_ip text not null,
  hero_heading text not null,
  hero_subheading text not null,
  promo_banner_text text not null,
  promo_banner_enabled boolean not null default false,
  discord_url text not null,
  youtube_url text not null,
  twitter_url text not null,
  available_gamemodes jsonb not null,
  featured_product_ids jsonb not null
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.categories enable row level security;
alter table public.bundles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.support_tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.site_settings enable row level security;

-- Helper function checking admin role
create or replace function public.is_admin()
returns boolean
language sql
security definer
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Public catalog read policies
create policy "Public read categories" on public.categories for select using (true);
create policy "Public read enabled products" on public.products for select using (enabled = true or public.is_admin());
create policy "Public read enabled bundles" on public.bundles for select using (enabled = true or public.is_admin());
create policy "Public read site settings" on public.site_settings for select using (true);

-- Customer own-data policies
create policy "Own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "Own profile update" on public.profiles for update using (id = auth.uid());

create policy "Own orders read" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "Own order items read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
create policy "Own invoices read" on public.invoices for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);

create policy "Own tickets read" on public.support_tickets for select using (user_id = auth.uid() or public.is_admin());
create policy "Own tickets insert" on public.support_tickets for insert with check (user_id = auth.uid());
create policy "Own tickets update" on public.support_tickets for update using (user_id = auth.uid() or public.is_admin());

create policy "Own ticket messages read" on public.ticket_messages for select using (
  exists (select 1 from public.support_tickets t where t.id = ticket_id and (t.user_id = auth.uid() or public.is_admin()))
);
create policy "Own ticket messages insert" on public.ticket_messages for insert with check (
  exists (select 1 from public.support_tickets t where t.id = ticket_id and (t.user_id = auth.uid() or public.is_admin()))
);

-- Admin full management policies
create policy "Admin manage products" on public.products for all using (public.is_admin());
create policy "Admin manage bundles" on public.bundles for all using (public.is_admin());
create policy "Admin manage orders" on public.orders for all using (public.is_admin());
create policy "Admin manage payments" on public.payments for all using (public.is_admin());
create policy "Admin manage settings" on public.site_settings for all using (public.is_admin());
