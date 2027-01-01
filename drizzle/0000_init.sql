BEGIN;

CREATE TABLE IF NOT EXISTS "users" (
  "id" serial PRIMARY KEY NOT NULL,
  "email" varchar(320) NOT NULL,
  "password_hash" text NOT NULL,
  "role" varchar(16) DEFAULT 'user' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "users_email_unique" UNIQUE("email")
);

CREATE TABLE IF NOT EXISTS "sessions" (
  "token_hash" varchar(64) PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL,
  "expires_at" timestamp NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "auth_login_attempts" (
  "key" varchar(64) PRIMARY KEY NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "window_started_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "admin_books" (
  "id" serial PRIMARY KEY NOT NULL,
  "title" text NOT NULL,
  "author" text DEFAULT 'Unknown author' NOT NULL,
  "cover_url" text,
  "source_url" text NOT NULL,
  "reading_url" text NOT NULL,
  "rights" text NOT NULL,
  "created_by" integer NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "entries" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer,
  "title" text DEFAULT '' NOT NULL,
  "content" text DEFAULT '' NOT NULL,
  "plain_text" text DEFAULT '' NOT NULL,
  "entry_date" date NOT NULL,
  "mood" varchar(24),
  "tags" text[] DEFAULT ARRAY[]::text[] NOT NULL,
  "location" text,
  "is_favorite" boolean DEFAULT false NOT NULL,
  "word_count" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "subjects" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer,
  "name" text NOT NULL,
  "code" varchar(32) DEFAULT '' NOT NULL,
  "day_of_week" integer NOT NULL,
  "start_time" varchar(5) NOT NULL,
  "end_time" varchar(5) NOT NULL,
  "room" text DEFAULT '' NOT NULL,
  "teacher" text DEFAULT '' NOT NULL,
  "color" varchar(24) DEFAULT 'sage' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "events" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer,
  "title" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "event_date" date NOT NULL,
  "start_time" varchar(5) DEFAULT '' NOT NULL,
  "end_time" varchar(5) DEFAULT '' NOT NULL,
  "type" varchar(24) DEFAULT 'personal' NOT NULL,
  "color" varchar(24) DEFAULT 'coral' NOT NULL,
  "completed" boolean DEFAULT false NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "saved_books" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer,
  "gutenberg_id" integer NOT NULL,
  "source_url" text,
  "provider" varchar(32) DEFAULT 'gutenberg' NOT NULL,
  "title" text NOT NULL,
  "author" text DEFAULT 'Unknown author' NOT NULL,
  "cover_url" text,
  "read_url" text,
  "subjects" text[] DEFAULT ARRAY[]::text[] NOT NULL,
  "formats" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "progress" integer DEFAULT 0 NOT NULL,
  "status" varchar(24) DEFAULT 'saved' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "places" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer,
  "name" text NOT NULL,
  "address" text DEFAULT '' NOT NULL,
  "latitude" double precision NOT NULL,
  "longitude" double precision NOT NULL,
  "note" text DEFAULT '' NOT NULL,
  "category" varchar(32) DEFAULT 'memory' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "ai_messages" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer,
  "role" varchar(16) NOT NULL,
  "content" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "app_settings" (
  "key" varchar(128) PRIMARY KEY NOT NULL,
  "user_id" integer,
  "value" text NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

-- Upgrades for pre-account databases
ALTER TABLE "entries" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "subjects" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "saved_books" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "saved_books" ADD COLUMN IF NOT EXISTS "source_url" text;
ALTER TABLE "saved_books" ADD COLUMN IF NOT EXISTS "provider" varchar(32) DEFAULT 'gutenberg' NOT NULL;
ALTER TABLE "places" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "ai_messages" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "app_settings" ADD COLUMN IF NOT EXISTS "user_id" integer;
ALTER TABLE "app_settings" ALTER COLUMN "key" TYPE varchar(128);

ALTER TABLE "saved_books" DROP CONSTRAINT IF EXISTS "saved_books_gutenberg_id_key";
CREATE UNIQUE INDEX IF NOT EXISTS "saved_books_user_book_idx" ON "saved_books" USING btree ("user_id", "gutenberg_id");

DO $$ BEGIN
  ALTER TABLE "admin_books" ADD CONSTRAINT "admin_books_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "app_settings" ADD CONSTRAINT "app_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "entries" ADD CONSTRAINT "entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "events" ADD CONSTRAINT "events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "places" ADD CONSTRAINT "places_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "saved_books" ADD CONSTRAINT "saved_books_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "subjects" ADD CONSTRAINT "subjects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

COMMIT;
