-- Enable pgvector extension for embeddings
create extension if not exists vector;

-- 1. User Profiles (Extends Clerk User)
create table public.user_profiles (
  id uuid references auth.users on delete cascade not null primary key, -- Will link to Clerk ID if synced, or just use Clerk ID as string
  clerk_id text unique not null,
  role text default 'user',
  bio text,
  created_at timestamptz default now()
);

-- 2. User Preferences (Personality Vector & Settings)
create table public.user_preferences (
  id uuid default gen_random_uuid() primary key,
  user_id text references public.user_profiles(clerk_id) on delete cascade not null,
  topics jsonb default '[]', -- e.g. ["AI", "Crypto"]
  style text default 'concise', -- "concise", "detailed", "eli5"
  theme_mode text default 'dark',
  
  -- New fields for Personality Control
  depth_level integer default 50, -- 0-100
  proactivity_level integer default 50, -- 0-100
  active_mode text default 'analyst', -- 'analyst', 'tutor', 'briefing', 'friend'
  
  -- New fields for Learning Journey
  sync_level integer default 0, -- Calculated based on interactions
  skills_map jsonb default '{}', -- e.g. {"Tech": 4, "Finance": 2}
  timeline jsonb default '[]', -- cached learning timeline events
  timeline_updated_at timestamptz, -- when timeline was last regenerated
  
  updated_at timestamptz default now()
);

-- 3. Memory Nodes (Knowledge Graph / Saved Items)
create table public.memories (
  id uuid default gen_random_uuid() primary key,
  user_id text references public.user_profiles(clerk_id) on delete cascade not null,
  content text not null,
  category text, -- "news", "concept", "opportunity"
  source_url text,
  title text,
  embedding vector(1536), -- For vector search (using OpenAI small model dim)
  created_at timestamptz default now()
);

-- 4. Chat History (Context)
create table public.chat_history (
  id uuid default gen_random_uuid() primary key,
  user_id text references public.user_profiles(clerk_id) on delete cascade not null,
  role text not null, -- "user", "assistant"
  content text not null,
  session_id uuid, -- To group conversations
  created_at timestamptz default now()
);

-- 5. Chat Sessions
create table public.chat_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id text references public.user_profiles(clerk_id) on delete cascade not null,
  title text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 6. Daily Briefings (System Generated)
create table public.daily_briefings (
  date date primary key, -- 'YYYY-MM-DD' format
  data jsonb, -- The complete Briefing JSON object
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS (Row Level Security) - Vital for security
alter table public.user_profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.memories enable row level security;
alter table public.chat_history enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.daily_briefings enable row level security;

-- Simple policy: Users can only see/edit their own data
-- Note: This requires properly passing Clerk ID to Supabase, or using a Service Role in API Routes for MVP.
-- For MVP API Route approach, we will use Service Role, so RLS won't block backend, but good to have.
