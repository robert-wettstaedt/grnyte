CREATE TABLE "forecast_cells" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"fixture" boolean NOT NULL,
	"region_fk" integer NOT NULL,
	"cell" text NOT NULL,
	"checked_at" timestamp with time zone,
	"crag_id" integer,
	"crag_name" text,
	"recheck_after" timestamp with time zone NOT NULL,
	"timezone" text
);
--> statement-breakpoint
ALTER TABLE "forecast_cells" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "forecast_links" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"fixture" boolean NOT NULL,
	"region_fk" integer NOT NULL,
	"area_fk" integer,
	"block_fk" integer,
	"crag_id" integer,
	"recheck_after" timestamp with time zone NOT NULL,
	CONSTRAINT "forecast_links_area_fk_unique" UNIQUE("area_fk"),
	CONSTRAINT "forecast_links_block_fk_unique" UNIQUE("block_fk"),
	CONSTRAINT "forecast_links_one_object" CHECK (num_nonnulls("forecast_links"."area_fk", "forecast_links"."block_fk") = 1)
);
--> statement-breakpoint
ALTER TABLE "forecast_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "forecast_records" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"fixture" boolean NOT NULL,
	"region_fk" integer NOT NULL,
	"crag_id" integer NOT NULL,
	"crag_name" text NOT NULL,
	"data" jsonb,
	"date" date NOT NULL,
	"fetched_at" timestamp with time zone,
	"refresh_after" timestamp with time zone NOT NULL,
	"resolution" text NOT NULL,
	"timezone" text
);
--> statement-breakpoint
ALTER TABLE "forecast_records" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "forecast_usage" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"day" date NOT NULL,
	"owner_fk" integer,
	"region_fk" integer,
	"requests" integer NOT NULL,
	"retry_after" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "forecast_usage" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "forecast_cells" ADD CONSTRAINT "forecast_cells_region_fk_regions_id_fk" FOREIGN KEY ("region_fk") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_links" ADD CONSTRAINT "forecast_links_region_fk_regions_id_fk" FOREIGN KEY ("region_fk") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_links" ADD CONSTRAINT "forecast_links_area_fk_areas_id_fk" FOREIGN KEY ("area_fk") REFERENCES "public"."areas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_links" ADD CONSTRAINT "forecast_links_block_fk_blocks_id_fk" FOREIGN KEY ("block_fk") REFERENCES "public"."blocks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_records" ADD CONSTRAINT "forecast_records_region_fk_regions_id_fk" FOREIGN KEY ("region_fk") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_usage" ADD CONSTRAINT "forecast_usage_owner_fk_users_id_fk" FOREIGN KEY ("owner_fk") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_usage" ADD CONSTRAINT "forecast_usage_region_fk_regions_id_fk" FOREIGN KEY ("region_fk") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "forecast_cells_key_idx" ON "forecast_cells" USING btree ("region_fk","cell");--> statement-breakpoint
CREATE INDEX "forecast_links_region_fk_idx" ON "forecast_links" USING btree ("region_fk");--> statement-breakpoint
CREATE UNIQUE INDEX "forecast_records_key_idx" ON "forecast_records" USING btree ("region_fk","crag_id","date","resolution");--> statement-breakpoint
CREATE UNIQUE INDEX "forecast_usage_region_day_idx" ON "forecast_usage" USING btree ("region_fk","day");--> statement-breakpoint
CREATE POLICY "region.read can read forecast_links" ON "forecast_links" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((SELECT authorize_in_region('region.read', "forecast_links"."region_fk")));--> statement-breakpoint
CREATE POLICY "region.read can read forecast_records" ON "forecast_records" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((SELECT authorize_in_region('region.read', "forecast_records"."region_fk")));--> statement-breakpoint
-- Only the publication's owner may add to it: anyone else gets a warning, not a failed release.
DO $$
DECLARE
  name text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'powersync') THEN
    FOREACH name IN ARRAY ARRAY['forecast_links', 'forecast_records'] LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables WHERE pubname = 'powersync' AND schemaname = 'public' AND tablename = name
      ) THEN
        EXECUTE format('ALTER PUBLICATION powersync ADD TABLE public.%I', name);
      END IF;
    END LOOP;
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE WARNING 'the powersync publication was not changed: %', SQLERRM;
END;
$$;
