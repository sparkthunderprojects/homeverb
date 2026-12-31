-- Supermarkets are filled nightly from OpenStreetMap into this table by a scheduled job.
create table if not exists homeverb.supermarket_directory (
  osm_id text primary key,
  name text not null,
  street text,
  city text,
  postcode text,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now()
);
create index if not exists supermarket_directory_lat_lng on homeverb.supermarket_directory (latitude, longitude);
alter table homeverb.supermarket_directory enable row level security;
create table if not exists homeverb.supermarket_cells (cell text primary key, done_at timestamptz, note text);
alter table homeverb.supermarket_cells enable row level security;
create or replace view homeverb.supermarket_directory_public as
  select osm_id, name, street, city, postcode, latitude, longitude from homeverb.supermarket_directory;
grant select on homeverb.supermarket_directory_public to anon, authenticated, service_role;
