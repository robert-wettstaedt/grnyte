CREATE TABLE "retired_uuids" (
	"created_by" integer,
	"kind" text NOT NULL,
	"region_fk" integer NOT NULL,
	"retired_at" timestamp with time zone DEFAULT now() NOT NULL,
	"row_id" integer NOT NULL,
	"uuid" uuid PRIMARY KEY NOT NULL
);
--> statement-breakpoint
ALTER TABLE "retired_uuids" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "areas" ADD COLUMN "uuid" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "blocks" ADD COLUMN "uuid" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "routes" ADD COLUMN "uuid" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "areas" ADD CONSTRAINT "areas_uuid_unique" UNIQUE("uuid");--> statement-breakpoint
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_uuid_unique" UNIQUE("uuid");--> statement-breakpoint
ALTER TABLE "routes" ADD CONSTRAINT "routes_uuid_unique" UNIQUE("uuid");--> statement-breakpoint
-- A device uuid is never reused: a hard delete retires it, and no insert may take it back except the restore of that
-- same row (kind, serial and region). Row triggers, so cascades and the region delete retire too, whatever handler
-- ran. The advisory lock on the uuid orders a create against an uncommitted delete of the same uuid.
CREATE OR REPLACE FUNCTION public.retire_device_uuid()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
  begin
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(OLD.uuid::text, 0));
    insert into public.retired_uuids (uuid, kind, row_id, region_fk, created_by)
    values (OLD.uuid, TG_TABLE_NAME, OLD.id, OLD.region_fk, OLD.created_by)
    on conflict (uuid) do nothing;
    return OLD;
  end;
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.refuse_retired_uuid()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
  declare
    retired public.retired_uuids;
  begin
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(NEW.uuid::text, 0));
    select * into retired from public.retired_uuids where uuid = NEW.uuid;
    if found and not (retired.kind = TG_TABLE_NAME and retired.row_id = NEW.id and retired.region_fk = NEW.region_fk) then
      raise exception 'device uuid % is retired', NEW.uuid using errcode = 'GU001';
    end if;
    return NEW;
  end;
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.clear_restored_uuid()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
  begin
    delete from public.retired_uuids where uuid = NEW.uuid;
    return NEW;
  end;
$$;--> statement-breakpoint
-- An update cannot move a row onto a retired uuid, or off the one every device knows it by.
CREATE OR REPLACE FUNCTION public.keep_device_uuid()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
  begin
    raise exception 'device uuid of %.% cannot change', TG_TABLE_NAME, OLD.id using errcode = 'GU002';
  end;
$$;--> statement-breakpoint
DO $$
  declare
    t text;
  begin
    foreach t in array array['areas', 'blocks', 'routes', 'ascents'] loop
      execute format('CREATE TRIGGER %I AFTER DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.retire_device_uuid()', t || '_retire_uuid', t);
      execute format('CREATE TRIGGER %I BEFORE INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.refuse_retired_uuid()', t || '_refuse_retired_uuid', t);
      execute format('CREATE TRIGGER %I AFTER INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.clear_restored_uuid()', t || '_clear_restored_uuid', t);
      execute format('CREATE TRIGGER %I BEFORE UPDATE OF uuid ON public.%I FOR EACH ROW WHEN (NEW.uuid IS DISTINCT FROM OLD.uuid) EXECUTE FUNCTION public.keep_device_uuid()', t || '_keep_uuid', t);
    end loop;
  end;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.retire_device_uuid() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.refuse_retired_uuid() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.clear_restored_uuid() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.keep_device_uuid() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
-- The region and creator of a retired uuid, for a delete sent again after its write id expired. Only to a member who
-- may read that region; nothing otherwise. A fixed list, like `id_was_issued`.
CREATE OR REPLACE FUNCTION public.retired_uuid_owner(entity text, candidate uuid)
RETURNS TABLE (region_fk integer, created_by integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
  begin
    if entity not in ('areas', 'ascents', 'blocks', 'routes') then
      raise exception 'retired_uuid_owner: unsupported entity %', entity using errcode = '22023';
    end if;
    return query
      select r.region_fk, r.created_by from public.retired_uuids r
      where r.uuid = candidate and r.kind = entity and public.authorize_in_region('region.read', r.region_fk);
  end;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.retired_uuid_owner(text, uuid) FROM PUBLIC, anon;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.retired_uuid_owner(text, uuid) TO authenticated;
