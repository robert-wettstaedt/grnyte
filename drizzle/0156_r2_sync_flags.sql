CREATE SCHEMA "sync_internal";
--> statement-breakpoint
CREATE TABLE "sync_internal"."latest_events" (
	"event_fk" integer NOT NULL,
	"object_id" integer NOT NULL,
	"object_type" text NOT NULL,
	CONSTRAINT "latest_events_object_type_object_id_pk" PRIMARY KEY("object_type","object_id")
);
--> statement-breakpoint
ALTER TABLE "sync_internal"."latest_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sync_internal"."sync_flag_queue" (
	"category" text,
	"event_fk" integer,
	"id" bigserial PRIMARY KEY NOT NULL,
	"object_id" integer,
	"object_type" text,
	"queued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"rebuild" boolean DEFAULT false NOT NULL,
	"region_fk" integer NOT NULL,
	"skips" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sync_internal"."sync_flag_queue" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "changes" ADD COLUMN "feed_recent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "changes" ADD COLUMN "latest" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "feed_recent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "latest" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "reactions" ADD COLUMN "feed_recent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sync_internal"."latest_events" ADD CONSTRAINT "latest_events_event_fk_events_id_fk" FOREIGN KEY ("event_fk") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "latest_events_event_fk_idx" ON "sync_internal"."latest_events" USING btree ("event_fk");--> statement-breakpoint
CREATE INDEX "sync_flag_queue_pair_idx" ON "sync_internal"."sync_flag_queue" USING btree ("region_fk","category") WHERE category is not null;--> statement-breakpoint
CREATE INDEX "sync_flag_queue_object_idx" ON "sync_internal"."sync_flag_queue" USING btree ("object_type","object_id") WHERE object_type is not null;--> statement-breakpoint
CREATE INDEX "sync_flag_queue_event_idx" ON "sync_internal"."sync_flag_queue" USING btree ("event_fk") WHERE event_fk is not null;--> statement-breakpoint
CREATE INDEX "changes_feed_recent_idx" ON "changes" USING btree ("region_fk") WHERE feed_recent;--> statement-breakpoint
CREATE INDEX "events_feed_recent_idx" ON "events" USING btree ("region_fk") WHERE feed_recent;--> statement-breakpoint
CREATE INDEX "reactions_feed_recent_idx" ON "reactions" USING btree ("region_fk") WHERE feed_recent;--> statement-breakpoint
-- R2 sync flags (CONTEXT.md "feed window", "latest event"). A user's write marks only its own new row and queues keys;
-- `process_sync_flag_queue`, run by pg_cron, repairs every other row. Recomputing inside the write deadlocks.
REVOKE ALL ON SCHEMA sync_internal FROM PUBLIC;--> statement-breakpoint
-- `listEvents`' category, the one SQL copy of it.
CREATE OR REPLACE FUNCTION sync_internal.event_category(p_ascent_fk integer, p_verb text) RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path = pg_catalog, pg_temp
AS $$
  SELECT CASE WHEN p_ascent_fk IS NOT NULL AND p_verb <> 'remove' THEN 'ascent' ELSE 'update' END
$$;--> statement-breakpoint
-- Bulk writers set `sync_internal.bulk` for their transaction; afterwards it reads back as '', never null.
CREATE OR REPLACE FUNCTION sync_internal.is_bulk() RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path = pg_catalog, pg_temp
AS $$
  SELECT coalesce(current_setting('sync_internal.bulk', true) = 'on', false)
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION sync_internal.queue_objects(p_region integer, p_area integer, p_block integer, p_route integer)
  RETURNS void
  LANGUAGE sql
  SET search_path = pg_catalog, pg_temp
AS $$
  INSERT INTO sync_internal.sync_flag_queue (region_fk, object_type, object_id, rebuild)
  SELECT p_region, o.object_type, o.object_id, sync_internal.is_bulk()
  FROM (VALUES ('area', p_area), ('block', p_block), ('route', p_route)) AS o (object_type, object_id)
  WHERE o.object_id IS NOT NULL
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION sync_internal.queue_pair(p_region integer, p_category text) RETURNS void
  LANGUAGE sql
  SET search_path = pg_catalog, pg_temp
AS $$
  INSERT INTO sync_internal.sync_flag_queue (region_fk, category, rebuild)
  VALUES (p_region, p_category, sync_internal.is_bulk())
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION sync_internal.queue_event(p_region integer, p_event integer) RETURNS void
  LANGUAGE sql
  SET search_path = pg_catalog, pg_temp
AS $$
  INSERT INTO sync_internal.sync_flag_queue (region_fk, event_fk, rebuild)
  VALUES (p_region, p_event, sync_internal.is_bulk())
$$;--> statement-breakpoint
-- A new event is the newest of its category and of its own object, so it marks itself without touching another row.
CREATE OR REPLACE FUNCTION public.events_mark_sync_flags() RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = sync_internal, public, pg_temp
AS $$
BEGIN
  NEW.feed_recent := NEW.batch IS NULL OR NEW.batch_size IS NOT NULL;
  NEW.latest := num_nonnulls(NEW.area_fk, NEW.block_fk, NEW.route_fk) > 0;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.events_queue_sync_flags() RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = sync_internal, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.feed_recent THEN
      PERFORM sync_internal.queue_pair(NEW.region_fk, sync_internal.event_category(NEW.ascent_fk, NEW.verb));
    END IF;
    PERFORM sync_internal.queue_objects(NEW.region_fk, NEW.area_fk, NEW.block_fk, NEW.route_fk);
    RETURN NULL;
  END IF;

  -- Deleting an unflagged row moves nothing: a pending fix of its flags already has a key queued.
  IF TG_OP = 'UPDATE' OR OLD.feed_recent THEN
    PERFORM sync_internal.queue_pair(OLD.region_fk, sync_internal.event_category(OLD.ascent_fk, OLD.verb));
  END IF;
  IF TG_OP = 'UPDATE' OR OLD.latest THEN
    PERFORM sync_internal.queue_objects(OLD.region_fk, OLD.area_fk, OLD.block_fk, OLD.route_fk);
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF (NEW.region_fk, sync_internal.event_category(NEW.ascent_fk, NEW.verb))
      IS DISTINCT FROM (OLD.region_fk, sync_internal.event_category(OLD.ascent_fk, OLD.verb)) THEN
      PERFORM sync_internal.queue_pair(NEW.region_fk, sync_internal.event_category(NEW.ascent_fk, NEW.verb));
    END IF;
    IF (NEW.area_fk, NEW.block_fk, NEW.route_fk) IS DISTINCT FROM (OLD.area_fk, OLD.block_fk, OLD.route_fk) THEN
      PERFORM sync_internal.queue_objects(NEW.region_fk, NEW.area_fk, NEW.block_fk, NEW.route_fk);
    END IF;
    -- A new time reorders every object its changes name too.
    IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      PERFORM sync_internal.queue_objects(c.region_fk, c.area_fk, c.block_fk, c.route_fk)
      FROM public.changes c
      WHERE c.event_fk = NEW.id AND num_nonnulls(c.area_fk, c.block_fk, c.route_fk) > 0;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;--> statement-breakpoint
-- A change or root emoji copies its event's flags: a plain read, no lock beyond the foreign key's.
CREATE OR REPLACE FUNCTION public.event_children_mark_sync_flags() RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = sync_internal, public, pg_temp
AS $$
DECLARE
  event_feed_recent boolean;
  event_latest boolean;
BEGIN
  SELECT e.feed_recent, e.latest INTO event_feed_recent, event_latest FROM public.events e WHERE e.id = NEW.event_fk;
  IF TG_TABLE_NAME = 'changes' THEN
    NEW.feed_recent := coalesce(event_feed_recent, false);
    NEW.latest := coalesce(event_latest, false);
  ELSE
    NEW.feed_recent := coalesce(event_feed_recent, false) AND NEW.type = 'emoji' AND NEW.parent_fk IS NULL;
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
-- The event key repairs a copy taken while the worker moved the event's flag in another transaction.
CREATE OR REPLACE FUNCTION public.changes_queue_sync_flags() RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = sync_internal, public, pg_temp
AS $$
BEGIN
  IF TG_OP <> 'INSERT' AND (TG_OP = 'UPDATE' OR OLD.latest) THEN
    PERFORM sync_internal.queue_objects(OLD.region_fk, OLD.area_fk, OLD.block_fk, OLD.route_fk);
  END IF;
  IF TG_OP <> 'DELETE' THEN
    PERFORM sync_internal.queue_event(NEW.region_fk, NEW.event_fk);
    PERFORM sync_internal.queue_objects(NEW.region_fk, NEW.area_fk, NEW.block_fk, NEW.route_fk);
  END IF;
  RETURN NULL;
END;
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.reactions_queue_sync_flags() RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = sync_internal, public, pg_temp
AS $$
BEGIN
  PERFORM sync_internal.queue_event(NEW.region_fk, NEW.event_fk);
  RETURN NULL;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "events_mark_sync_flags"
BEFORE INSERT ON "events"
FOR EACH ROW EXECUTE FUNCTION public.events_mark_sync_flags();--> statement-breakpoint
CREATE TRIGGER "events_queue_sync_flags"
AFTER INSERT OR DELETE OR UPDATE OF
  region_fk, created_at, batch, batch_size, ascent_fk, verb, area_fk, block_fk, file_fk, route_fk, subject_fk
ON "events"
FOR EACH ROW EXECUTE FUNCTION public.events_queue_sync_flags();--> statement-breakpoint
CREATE TRIGGER "changes_mark_sync_flags"
BEFORE INSERT ON "changes"
FOR EACH ROW EXECUTE FUNCTION public.event_children_mark_sync_flags();--> statement-breakpoint
CREATE TRIGGER "changes_queue_sync_flags"
AFTER INSERT OR DELETE OR UPDATE OF event_fk, area_fk, ascent_fk, block_fk, file_fk, route_fk, subject_fk
ON "changes"
FOR EACH ROW EXECUTE FUNCTION public.changes_queue_sync_flags();--> statement-breakpoint
CREATE TRIGGER "reactions_mark_sync_flags"
BEFORE INSERT ON "reactions"
FOR EACH ROW EXECUTE FUNCTION public.event_children_mark_sync_flags();--> statement-breakpoint
CREATE TRIGGER "reactions_queue_sync_flags"
AFTER INSERT ON "reactions"
FOR EACH ROW
WHEN (NEW.type = 'emoji' AND NEW.parent_fk IS NULL)
EXECUTE FUNCTION public.reactions_queue_sync_flags();--> statement-breakpoint
-- A flag-only update is the worker's: it moves no marker (0153) and no count (0115, 0117).
DROP TRIGGER "events_touch_marker" ON "events";--> statement-breakpoint
CREATE TRIGGER "events_touch_marker"
AFTER INSERT OR DELETE ON "events"
FOR EACH ROW EXECUTE FUNCTION public.touch_marker();--> statement-breakpoint
CREATE TRIGGER "events_touch_marker_update"
AFTER UPDATE ON "events"
FOR EACH ROW
WHEN ((to_jsonb(OLD) - 'feed_recent' - 'latest') IS DISTINCT FROM (to_jsonb(NEW) - 'feed_recent' - 'latest'))
EXECUTE FUNCTION public.touch_marker();--> statement-breakpoint
DROP TRIGGER "reactions_sync_event_comment_count" ON "reactions";--> statement-breakpoint
CREATE TRIGGER "reactions_sync_event_comment_count"
AFTER INSERT OR DELETE ON "reactions"
FOR EACH ROW EXECUTE FUNCTION public.sync_event_comment_count();--> statement-breakpoint
CREATE TRIGGER "reactions_sync_event_comment_count_update"
AFTER UPDATE ON "reactions"
FOR EACH ROW
WHEN ((to_jsonb(OLD) - 'feed_recent') IS DISTINCT FROM (to_jsonb(NEW) - 'feed_recent'))
EXECUTE FUNCTION public.sync_event_comment_count();--> statement-breakpoint
DROP TRIGGER "sync_event_promoted" ON "reactions";--> statement-breakpoint
CREATE TRIGGER "sync_event_promoted"
AFTER INSERT OR DELETE ON "reactions"
FOR EACH ROW EXECUTE FUNCTION public.sync_event_promoted();--> statement-breakpoint
CREATE TRIGGER "sync_event_promoted_update"
AFTER UPDATE ON "reactions"
FOR EACH ROW
WHEN ((to_jsonb(OLD) - 'feed_recent') IS DISTINCT FROM (to_jsonb(NEW) - 'feed_recent'))
EXECUTE FUNCTION public.sync_event_promoted();--> statement-breakpoint
-- Children take their event's flags; reactions only as a root emoji.
CREATE OR REPLACE FUNCTION sync_internal.mirror_events(p_events integer[]) RETURNS void
  LANGUAGE sql
  SET search_path = pg_catalog, pg_temp
AS $$
  UPDATE public.changes c SET feed_recent = e.feed_recent, latest = e.latest
  FROM public.events e
  WHERE e.id = ANY (p_events) AND c.event_fk = e.id
    AND (c.feed_recent, c.latest) IS DISTINCT FROM (e.feed_recent, e.latest);

  UPDATE public.reactions r SET feed_recent = (e.feed_recent AND r.type = 'emoji' AND r.parent_fk IS NULL)
  FROM public.events e
  WHERE e.id = ANY (p_events) AND r.event_fk = e.id
    AND r.feed_recent IS DISTINCT FROM (e.feed_recent AND r.type = 'emoji' AND r.parent_fk IS NULL);
$$;--> statement-breakpoint
-- The newest 100 feed-visible events of a pair keep the flag, every other flagged one loses it. A rebuild also
-- re-derives the children of every flagged event, and of unflagged events whose children still carry the mark.
CREATE OR REPLACE FUNCTION sync_internal.recompute_window(p_region integer, p_category text, p_rebuild boolean)
  RETURNS void
  LANGUAGE plpgsql
  SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  moved integer[];
BEGIN
  WITH ranked AS (
    SELECT e.id FROM public.events e
    WHERE e.region_fk = p_region
      AND sync_internal.event_category(e.ascent_fk, e.verb) = p_category
      AND (e.batch IS NULL OR e.batch_size IS NOT NULL)
    ORDER BY e.created_at DESC, e.id DESC
    LIMIT 100
  ), gained AS (
    UPDATE public.events e SET feed_recent = true
    FROM ranked WHERE e.id = ranked.id AND NOT e.feed_recent
    RETURNING e.id
  ), lost AS (
    UPDATE public.events e SET feed_recent = false
    WHERE e.region_fk = p_region AND e.feed_recent
      AND sync_internal.event_category(e.ascent_fk, e.verb) = p_category
      AND e.id NOT IN (SELECT id FROM ranked)
    RETURNING e.id
  )
  SELECT coalesce(array_agg(id), '{}') INTO moved FROM (SELECT id FROM gained UNION ALL SELECT id FROM lost) AS m;

  IF p_rebuild THEN
    moved := moved
      || ARRAY(SELECT e.id FROM public.events e
               WHERE e.region_fk = p_region AND e.feed_recent
                 AND sync_internal.event_category(e.ascent_fk, e.verb) = p_category)
      || ARRAY(SELECT c.event_fk FROM public.changes c JOIN public.events e ON e.id = c.event_fk
               WHERE c.region_fk = p_region AND c.feed_recent AND NOT e.feed_recent
                 AND sync_internal.event_category(e.ascent_fk, e.verb) = p_category)
      || ARRAY(SELECT r.event_fk FROM public.reactions r JOIN public.events e ON e.id = r.event_fk
               WHERE r.region_fk = p_region AND r.feed_recent AND NOT e.feed_recent
                 AND sync_internal.event_category(e.ascent_fk, e.verb) = p_category)
      || ARRAY(SELECT c.event_fk FROM public.changes c JOIN public.events e ON e.id = c.event_fk
               WHERE c.region_fk = p_region AND c.latest AND NOT e.latest
                 AND sync_internal.event_category(e.ascent_fk, e.verb) = p_category);
  END IF;
  PERFORM sync_internal.mirror_events(moved);
END;
$$;--> statement-breakpoint
-- `listEvents`' scope rule: events about the object, plus events whose changes name it, newest by (created_at, id).
CREATE OR REPLACE FUNCTION sync_internal.recompute_latest(p_type text, p_object integer) RETURNS void
  LANGUAGE plpgsql
  SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  newest integer;
  previous integer;
  flagged integer[];
BEGIN
  IF p_type NOT IN ('area', 'block', 'route') THEN
    RETURN;
  END IF;
  EXECUTE format($q$
    WITH touching AS (
      SELECT e.id, e.created_at, e.latest FROM public.events e WHERE e.%1$I = $1
      UNION
      SELECT e.id, e.created_at, e.latest FROM public.changes c JOIN public.events e ON e.id = c.event_fk
      WHERE c.%1$I = $1
    )
    SELECT (SELECT id FROM touching ORDER BY created_at DESC, id DESC LIMIT 1), ARRAY(SELECT id FROM touching WHERE latest)
  $q$, p_type || '_fk') INTO newest, flagged USING p_object;

  SELECT l.event_fk INTO previous FROM sync_internal.latest_events l
  WHERE l.object_type = p_type AND l.object_id = p_object;
  IF newest IS NULL THEN
    DELETE FROM sync_internal.latest_events l WHERE l.object_type = p_type AND l.object_id = p_object;
  ELSIF previous IS DISTINCT FROM newest THEN
    INSERT INTO sync_internal.latest_events (object_type, object_id, event_fk) VALUES (p_type, p_object, newest)
    ON CONFLICT (object_type, object_id) DO UPDATE SET event_fk = excluded.event_fk;
  END IF;

  UPDATE public.events e
  SET latest = EXISTS (SELECT 1 FROM sync_internal.latest_events l WHERE l.event_fk = e.id)
  WHERE e.id = ANY (flagged || previous || newest)
    AND e.latest IS DISTINCT FROM EXISTS (SELECT 1 FROM sync_internal.latest_events l WHERE l.event_fk = e.id);
  -- Not only the events whose flag moved: a change written with triggers off under an unchanged event needs it too.
  PERFORM sync_internal.mirror_events(flagged || previous || newest);
END;
$$;--> statement-breakpoint
-- Claims a key's committed queue rows, then recomputes it. A row committed later stays queued for the next run.
CREATE OR REPLACE FUNCTION sync_internal.process_sync_flag_key(
  p_region integer, p_category text, p_type text, p_object integer, p_event integer
) RETURNS void
  LANGUAGE plpgsql
  SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  claimed integer;
  rebuild boolean;
BEGIN
  IF p_category IS NOT NULL THEN
    WITH c AS (
      DELETE FROM sync_internal.sync_flag_queue q WHERE q.region_fk = p_region AND q.category = p_category
      RETURNING q.rebuild
    )
    SELECT count(*), bool_or(c.rebuild) INTO claimed, rebuild FROM c;
    IF claimed > 0 THEN
      PERFORM sync_internal.recompute_window(p_region, p_category, rebuild);
    END IF;
  ELSIF p_type IS NOT NULL THEN
    DELETE FROM sync_internal.sync_flag_queue q WHERE q.object_type = p_type AND q.object_id = p_object;
    IF FOUND THEN
      PERFORM sync_internal.recompute_latest(p_type, p_object);
    END IF;
  ELSE
    DELETE FROM sync_internal.sync_flag_queue q WHERE q.event_fk = p_event;
    IF FOUND THEN
      PERFORM sync_internal.mirror_events(ARRAY[p_event]);
    END IF;
  END IF;
END;
$$;--> statement-breakpoint
-- One pg_cron tick as one short transaction: user keys first, then fewest skips, then oldest, for at most 300 ms.
-- A key meeting a held row gives up after 50 ms and drops back, as does one whose newest event was deleted between
-- its read and its `latest_events` write. `query_canceled` is not caught: a run past the cron command's statement
-- timeout rolls back whole.
CREATE OR REPLACE FUNCTION sync_internal.process_sync_flag_queue() RETURNS integer
  LANGUAGE plpgsql
  SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  started timestamptz := clock_timestamp();
  k record;
  done integer := 0;
BEGIN
  IF NOT pg_try_advisory_xact_lock(hashtext('sync_flags'), 0) THEN
    RETURN 0;
  END IF;
  PERFORM set_config('lock_timeout', '50ms', true);

  FOR k IN
    SELECT q.region_fk, q.category, q.object_type, q.object_id, q.event_fk
    FROM sync_internal.sync_flag_queue q
    GROUP BY q.region_fk, q.category, q.object_type, q.object_id, q.event_fk
    ORDER BY bool_and(q.rebuild), max(q.skips), min(q.id)
  LOOP
    EXIT WHEN clock_timestamp() - started > interval '300 milliseconds';
    BEGIN
      PERFORM sync_internal.process_sync_flag_key(k.region_fk, k.category, k.object_type, k.object_id, k.event_fk);
      done := done + 1;
    EXCEPTION WHEN lock_not_available OR foreign_key_violation THEN
      UPDATE sync_internal.sync_flag_queue q SET skips = q.skips + 1
      WHERE q.region_fk = k.region_fk
        AND q.category IS NOT DISTINCT FROM k.category
        AND q.object_type IS NOT DISTINCT FROM k.object_type
        AND q.object_id IS NOT DISTINCT FROM k.object_id
        AND q.event_fk IS NOT DISTINCT FROM k.event_fk;
    END;
  END LOOP;
  RETURN done;
END;
$$;--> statement-breakpoint
-- Re-checks a whole region later, as rebuild keys: the nightly safety net, the backfill, and any script that wrote
-- with triggers off. Also drops pointers to events deleted with triggers off.
CREATE OR REPLACE FUNCTION sync_internal.enqueue_region(p_region integer) RETURNS void
  LANGUAGE sql
  SET search_path = pg_catalog, pg_temp
AS $$
  INSERT INTO sync_internal.sync_flag_queue (region_fk, category, rebuild)
  VALUES (p_region, 'ascent', true), (p_region, 'update', true);

  INSERT INTO sync_internal.sync_flag_queue (region_fk, object_type, object_id, rebuild)
  SELECT p_region, 'area', a.id, true FROM public.areas a WHERE a.region_fk = p_region
  UNION ALL
  SELECT p_region, 'block', b.id, true FROM public.blocks b WHERE b.region_fk = p_region
  UNION ALL
  SELECT p_region, 'route', r.id, true FROM public.routes r WHERE r.region_fk = p_region;

  DELETE FROM sync_internal.latest_events l WHERE NOT EXISTS (SELECT 1 FROM public.events e WHERE e.id = l.event_fk);
$$;--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION
  sync_internal.event_category(integer, text),
  sync_internal.is_bulk(),
  sync_internal.queue_objects(integer, integer, integer, integer),
  sync_internal.queue_pair(integer, text),
  sync_internal.queue_event(integer, integer),
  sync_internal.mirror_events(integer[]),
  sync_internal.recompute_window(integer, text, boolean),
  sync_internal.recompute_latest(text, integer),
  sync_internal.process_sync_flag_key(integer, text, text, integer, integer),
  sync_internal.process_sync_flag_queue(),
  sync_internal.enqueue_region(integer),
  public.events_mark_sync_flags(),
  public.events_queue_sync_flags(),
  public.event_children_mark_sync_flags(),
  public.changes_queue_sync_flags(),
  public.reactions_queue_sync_flags()
FROM PUBLIC, anon, authenticated;--> statement-breakpoint
SELECT sync_internal.enqueue_region(id) FROM public.regions;--> statement-breakpoint
-- Only the publication's owner may add to it: anyone else gets a warning, not a failed release.
DO $$
DECLARE
  name text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'powersync') THEN
    FOREACH name IN ARRAY ARRAY['changes', 'events', 'notifications', 'reactions'] LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'powersync' AND schemaname = 'public' AND tablename = name
      ) THEN
        EXECUTE format('ALTER PUBLICATION powersync ADD TABLE public.%I', name);
      END IF;
    END LOOP;
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE WARNING 'the powersync publication was not changed: %', SQLERRM;
END;
$$;--> statement-breakpoint
-- By name, so a rerun replaces them. A pg_cron too old for seconds fails here: a slower worker breaks the 10 s promise.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'sync-flag-worker', '5 seconds',
      $c$set statement_timeout = '800ms'; select sync_internal.process_sync_flag_queue();$c$
    );
    PERFORM cron.schedule(
      'sync-flag-nightly', '17 3 * * *',
      $c$select sync_internal.enqueue_region(id) from public.regions;$c$
    );
  END IF;
END;
$$;