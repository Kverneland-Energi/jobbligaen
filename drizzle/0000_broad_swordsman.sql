CREATE TABLE "contestants" (
	"id" serial PRIMARY KEY NOT NULL,
	"season_id" integer NOT NULL,
	"name" text NOT NULL,
	"found_on_day" integer,
	"image_url" text,
	CONSTRAINT "contestants_season_id_name_unique" UNIQUE("season_id","name")
);
--> statement-breakpoint
CREATE TABLE "entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"season_id" integer NOT NULL,
	"player_name" text NOT NULL,
	"edit_token_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entries_season_id_player_name_unique" UNIQUE("season_id","player_name")
);
--> statement-breakpoint
CREATE TABLE "entry_picks" (
	"entry_id" integer NOT NULL,
	"rank" integer NOT NULL,
	"contestant_id" integer NOT NULL,
	CONSTRAINT "entry_picks_entry_id_rank_pk" PRIMARY KEY("entry_id","rank"),
	CONSTRAINT "entry_picks_entry_id_contestant_id_unique" UNIQUE("entry_id","contestant_id")
);
--> statement-breakpoint
CREATE TABLE "entry_side_bets" (
	"entry_id" integer NOT NULL,
	"side_bet_id" integer NOT NULL,
	"answer" boolean NOT NULL,
	CONSTRAINT "entry_side_bets_entry_id_side_bet_id_pk" PRIMARY KEY("entry_id","side_bet_id")
);
--> statement-breakpoint
CREATE TABLE "seasons" (
	"id" serial PRIMARY KEY NOT NULL,
	"year" integer NOT NULL,
	"title" text NOT NULL,
	"total_days" integer DEFAULT 24 NOT NULL,
	"current_day" integer DEFAULT 0 NOT NULL,
	"picks_lock_at" timestamp with time zone,
	"side_bet_points" integer DEFAULT 10 NOT NULL,
	"multipliers" jsonb DEFAULT '[5,4,3,2,1]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "seasons_year_unique" UNIQUE("year")
);
--> statement-breakpoint
CREATE TABLE "side_bets" (
	"id" serial PRIMARY KEY NOT NULL,
	"season_id" integer NOT NULL,
	"question" text NOT NULL,
	"outcome" boolean,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contestants" ADD CONSTRAINT "contestants_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_picks" ADD CONSTRAINT "entry_picks_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_picks" ADD CONSTRAINT "entry_picks_contestant_id_contestants_id_fk" FOREIGN KEY ("contestant_id") REFERENCES "public"."contestants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_side_bets" ADD CONSTRAINT "entry_side_bets_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_side_bets" ADD CONSTRAINT "entry_side_bets_side_bet_id_side_bets_id_fk" FOREIGN KEY ("side_bet_id") REFERENCES "public"."side_bets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "side_bets" ADD CONSTRAINT "side_bets_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE cascade ON UPDATE no action;