-- Role lookup reads only the caller's own membership through RLS; no privilege bypass needed.
alter function public.has_agency_role(uuid) security invoker;
-- Cover the administrative author foreign key.
create index agency_memberships_created_by_idx on public.agency_memberships(created_by);