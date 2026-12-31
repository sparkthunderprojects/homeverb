-- Gyms for the directory, map and postcode pages. Source: The Gym Directory (Sport England Active Places, CC BY 4.0), England only.
create table if not exists homeverb.gym_directory (
  id uuid primary key default gen_random_uuid(),
  source_id text unique,
  slug text not null unique,
  name text not null,
  category text default 'Gym',
  website text,
  phone text,
  street text,
  city text,
  region text,
  postcode text,
  latitude numeric,
  longitude numeric,
  source text,
  licence text,
  created_at timestamptz not null default now()
);
alter table homeverb.gym_directory enable row level security;
create index if not exists gym_directory_city_idx on homeverb.gym_directory (lower(city));
create index if not exists gym_directory_name_idx on homeverb.gym_directory (lower(name));
create index if not exists gym_directory_postcode_idx on homeverb.gym_directory (upper(replace(postcode, ' ', '')));

-- Public read view (the table itself has row level security and no public policy, like agency_directory).
create or replace view homeverb.gym_directory_public as
  select id, slug, name, category, website, phone, street, city, region, postcode, latitude, longitude, source, licence
  from homeverb.gym_directory;
grant select on homeverb.gym_directory_public to anon, authenticated, service_role;
