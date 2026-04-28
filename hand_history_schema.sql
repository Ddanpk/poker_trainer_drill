-- Create the hand_histories table
create table hand_histories (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  raw_text text not null,
  room text,
  game_type text,
  hand_id text,
  player_name text,
  stats jsonb -- Pre-calculated stats for this hand
);

-- Set up Row Level Security (RLS)
alter table hand_histories enable row level security;

-- Allow public access for now (matching existing project pattern)
create policy "Public hand_histories are viewable by everyone."
  on hand_histories for select
  using ( true );

create policy "Anyone can insert hand_histories."
  on hand_histories for insert
  with check ( true );
