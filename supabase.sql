-- ============================================================
-- Board Covita y Jorge - esquema para Supabase
-- Pega todo este archivo en: Supabase > SQL Editor > New query
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Pines
-- ------------------------------------------------------------
create table if not exists public.pins (
  id uuid primary key default gen_random_uuid(),
  title text,
  description text,
  duration text,
  image_url text,
  media_url text,
  source_url text,
  board_url text,
  raw_data jsonb,
  type text not null default 'image',
  added_by text,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Columnas que pueden faltar si la tabla ya existia de una version anterior
alter table public.pins add column if not exists added_by text;
alter table public.pins add column if not exists is_deleted boolean not null default false;
alter table public.pins add column if not exists deleted_at timestamptz;

-- source_url unico para poder hacer upsert sin duplicar pines
create unique index if not exists pins_source_url_key on public.pins (source_url);
create index if not exists pins_created_at_idx on public.pins (created_at desc);
create index if not exists pins_type_idx on public.pins (type);

-- ------------------------------------------------------------
-- Comentarios (con respuestas anidadas)
-- ------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  pin_id uuid not null references public.pins(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  content text not null,
  author text not null,
  created_at timestamptz not null default now()
);

alter table public.comments add column if not exists parent_id uuid references public.comments(id) on delete cascade;

create index if not exists comments_pin_id_idx on public.comments (pin_id);
create index if not exists comments_created_at_idx on public.comments (created_at asc);

-- ------------------------------------------------------------
-- Reacciones por pin: una reaccion por persona y pin
-- ------------------------------------------------------------
create table if not exists public.pin_reactions (
  id uuid primary key default gen_random_uuid(),
  pin_id uuid not null references public.pins(id) on delete cascade,
  author text not null check (author in ('Novio', 'Novia')),
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (pin_id, author)
);

create index if not exists pin_reactions_pin_id_idx on public.pin_reactions (pin_id);

-- ------------------------------------------------------------
-- Nombres editables compartidos para los dos perfiles
-- ------------------------------------------------------------
create table if not exists public.board_settings (
  role text primary key check (role in ('Novio', 'Novia')),
  display_name text not null check (char_length(display_name) between 1 and 24),
  profile_color text,
  updated_at timestamptz not null default now()
);

alter table public.board_settings add column if not exists profile_color text;
update public.board_settings
set profile_color = case role when 'Novia' then 'rose' else 'sky' end
where profile_color is null;
alter table public.board_settings alter column profile_color set default 'sky';
alter table public.board_settings alter column profile_color set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'board_settings_profile_color_check'
      and conrelid = 'public.board_settings'::regclass
  ) then
    alter table public.board_settings
      add constraint board_settings_profile_color_check
      check (profile_color in ('sky', 'rose', 'violet', 'emerald', 'amber', 'cyan', 'fuchsia', 'orange'));
  end if;
end
$$;

insert into public.board_settings (role, display_name, profile_color)
values ('Novio', 'Jorge', 'sky'), ('Novia', 'Covita', 'rose')
on conflict (role) do nothing;

-- ------------------------------------------------------------
-- Seguridad: todo se lee/escribe desde el servidor (service role),
-- nunca directamente desde el navegador.
-- ------------------------------------------------------------
alter table public.pins enable row level security;
alter table public.comments enable row level security;
alter table public.pin_reactions enable row level security;
alter table public.board_settings enable row level security;

-- (Sin policies: el service role las ignora y el resto no puede tocar nada.)

-- ------------------------------------------------------------
-- Permisos para el rol que usa la app desde el servidor.
-- Si al importar ves "permission denied for table pins", ejecuta
-- estas tres lineas en el SQL Editor.
-- ------------------------------------------------------------
grant usage on schema public to service_role;
grant all privileges on table public.pins to service_role;
grant all privileges on table public.comments to service_role;
grant all privileges on table public.pin_reactions to service_role;
grant all privileges on table public.board_settings to service_role;
