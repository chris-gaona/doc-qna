explain analyze
with q as (
  select embedding from public.chunks where chunk_index = 0 limit 1
)
select m.content, m.similarity
from q, public.match_chunks(q.embedding, 5, 0.9) m;