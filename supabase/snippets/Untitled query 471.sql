with q as (
  select embedding from chunks where chunk_index = 0 limit 1
)
select c.content,
       1 - (c.embedding <=> q.embedding) as similarity
from chunks c, q
order by c.embedding <=> q.embedding
limit 5;