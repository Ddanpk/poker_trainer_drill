-- Create the ranges table
create table ranges (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  combos jsonb not null
);

-- Set up Row Level Security (RLS)
alter table ranges enable row level security;

-- Allow public read access (optional, depending on requirements)
create policy "Public ranges are viewable by everyone."
  on ranges for select
  using ( true );

-- Allow public insert access (for demo purposes, usually restricted to auth users)
create policy "Anyone can insert ranges."
  on ranges for insert
  with check ( true );
