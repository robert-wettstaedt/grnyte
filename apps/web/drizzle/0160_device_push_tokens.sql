CREATE TABLE "device_push_tokens" (
	"apns_environment" text,
	"app_version" text NOT NULL,
	"auth_user_fk" uuid NOT NULL,
	"bundle_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "device_push_tokens_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"installation_id" uuid NOT NULL,
	"keys" jsonb,
	"platform" text NOT NULL,
	"session_id" uuid NOT NULL,
	"token" text NOT NULL,
	"transport" text NOT NULL,
	"user_fk" integer NOT NULL,
	CONSTRAINT "device_push_tokens_installation_id_unique" UNIQUE("installation_id"),
	CONSTRAINT "device_push_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "device_push_tokens" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "device_push_tokens" ADD CONSTRAINT "device_push_tokens_auth_user_fk_users_id_fk" FOREIGN KEY ("auth_user_fk") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "device_push_tokens" ADD CONSTRAINT "device_push_tokens_user_fk_users_id_fk" FOREIGN KEY ("user_fk") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "device_push_tokens_auth_user_fk_idx" ON "device_push_tokens" USING btree ("auth_user_fk");--> statement-breakpoint
CREATE INDEX "device_push_tokens_user_fk_idx" ON "device_push_tokens" USING btree ("user_fk");--> statement-breakpoint
CREATE INDEX "device_push_tokens_session_id_idx" ON "device_push_tokens" USING btree ("session_id");