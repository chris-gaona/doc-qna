select content, 1 - (embedding <=> embedding) as similarity
from public.chunks
limit 3