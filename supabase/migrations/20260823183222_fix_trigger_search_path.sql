/*
# Fix trigger function search_path

Sets an explicit search_path on the update_updated_at_column function
to resolve the security advisor warning about mutable search_path.
*/

ALTER FUNCTION public.update_updated_at_column() SET search_path = public, pg_temp;
