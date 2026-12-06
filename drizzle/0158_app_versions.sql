CREATE TABLE "app_versions" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"optional" text,
	"required" text,
	CONSTRAINT "app_versions_one_row" CHECK ("app_versions"."id" = 1),
	CONSTRAINT "app_versions_optional_format" CHECK ("app_versions"."optional" ~ '^\d+\.\d+\.\d+$'),
	CONSTRAINT "app_versions_required_format" CHECK ("app_versions"."required" ~ '^\d+\.\d+\.\d+$')
);
--> statement-breakpoint
ALTER TABLE "app_versions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "authenticated users can read app versions" ON "app_versions" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
INSERT INTO "app_versions" ("id") VALUES (1) ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Only the publication's owner may add to it: anyone else gets a warning, not a failed release.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'powersync') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'powersync' AND schemaname = 'public' AND tablename = 'app_versions'
  ) THEN
    ALTER PUBLICATION powersync ADD TABLE public.app_versions;
  END IF;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE WARNING 'the powersync publication was not changed: %', SQLERRM;
END;
$$;
