-- Documents and their embedded chunks for retrieval.
-- Embedding dimension 1024 matches Voyage's default output for voyage-3.
-- If the embedding model changes, this column's dimension must change too.

create extension if not exists vector with schema extensions;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source text,
  created_at timestamptz not null default now()
);

create table public.chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  embedding extensions.vector(1024) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

-- Approximate nearest-neighbour index for cosine similarity search.
create index chunks_embedding_hnsw_idx
  on public.chunks using hnsw (embedding extensions.vector_cosine_ops);

-- Row level security is on with no policies: anon and authenticated
-- clients get no access. The server uses the secret key, which bypasses RLS.
alter table public.documents enable row level security;
alter table public.chunks enable row level security;
