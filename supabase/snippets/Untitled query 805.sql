delete from documents where title = 'vector demo';

with d as (
  insert into documents (title) values ('vector demo') returning id
)
insert into chunks (document_id, chunk_index, content, embedding)
select d.id, g, 'demo chunk ' || g,
       array(select random() + g from generate_series(1, 1024))::extensions.vector(1024)
from d, generate_series(0, 4) as g;