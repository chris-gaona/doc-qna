-- Vector similarity search over chunks.
-- Returns the closest chunks to a query embedding, best match first.
-- Called from the app through supabase-js: supabase.rpc('match_chunks', {...}).

create or replace function public.match_chunks (
  query_embedding extensions.vector(1024),
  match_count integer default 5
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
  order by c.embedding <=> query_embedding
  limit match_count;
$$;
