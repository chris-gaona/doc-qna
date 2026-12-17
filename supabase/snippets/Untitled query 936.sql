select pg_get_function_identity_arguments(oid) as args
from pg_proc
where proname = 'match_chunks';