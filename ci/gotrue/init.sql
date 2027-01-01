-- What GoTrue expects before its own migrations. `ci/shim.sql` adds the rest of the Supabase surface after them.
create role supabase_auth_admin login createrole noinherit password 'postgres';
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create schema auth authorization supabase_auth_admin;
alter role supabase_auth_admin set search_path = auth;
