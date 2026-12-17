-- Adds a minimum similarity filter to match_chunks.
--
-- Postgres identifies a function by its name AND its argument types. Adding a
-- parameter creates a second function with the same name instead of replacing
-- the first, so the old two-argument version has to be dropped explicitly.
-- Without this, rpc calls could be ambiguous or hit the old function.
drop function if exists public.match_chunks(extensions.vector, integer);

create or replace function public.match_chunks (
  query_embedding extensions.vector(1024),
  match_count integer default 5,
  -- Cosine similarity ranges from -1 to 1. The default of -1 keeps every row,
  -- so existing callers see the same results as before. Use 0 or higher to
  -- drop unrelated chunks.
  min_similarity double precision default -1.0
)
returns table (
  id uuid,
  document_id uuid,
  chunk_index integer,
  content text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
as $$
  select
    c.id,
    c.document_id,
    c.chunk_index,
    c.content,
    c.metadata,
    1 - (c.embedding <=> query_embedding) as similarity
  from public.chunks c
  -- Remove chunks below the threshold before the limit is applied. The index
  -- returns a fixed set of candidates, so a high threshold can return fewer
  -- than match_count rows even when more relevant chunks exist.
  where 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit match_count;
$$;
