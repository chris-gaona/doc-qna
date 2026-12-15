with d as (
  insert into documents (title) values ('vector demo') returning id
)
insert into chunks (document_id, chunk_index, content, embedding)
select d.id, g, 'demo chunk ' || g,
       (select array_agg(random())::extensions.vector(1024)
        from generate_series(1, 1024))
from d, generate_series(0, 4) as g;