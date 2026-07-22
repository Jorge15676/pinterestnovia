-- Supabase schema for private pins app
-- Run this in Supabase SQL editor

create table if not exists pins (
  id uuid default gen_random_uuid() primary key,
  title text,
  description text,
  duration text,
  image_url text,
  media_url text,
  source_url text,
  board_url text,
  raw_data jsonb,
  type text default 'image',
  is_deleted boolean default false,
  deleted_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists comments (
  id uuid default gen_random_uuid() primary key,
  pin_id uuid references pins(id) on delete cascade,
  content text,
  author text,
  author_team text,
  created_at timestamptz default now()
);

create table if not exists hidden_pins (
  id uuid default gen_random_uuid() primary key,
  source_url text unique,
  pin_id uuid,
  created_at timestamptz default now()
);
