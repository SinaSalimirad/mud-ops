CREATE TABLE "surveys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"md_m" numeric(10, 3) NOT NULL,
	"inclination_deg" numeric(5, 2) NOT NULL,
	"azimuth_deg" numeric(5, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "survey_well_id_md_unique" UNIQUE("well_id","md_m"),
	CONSTRAINT "survey_md_nonnegative" CHECK ("surveys"."md_m" >= 0),
	CONSTRAINT "survey_finite" CHECK ('NaN'::numeric NOT IN ("surveys"."md_m", "surveys"."inclination_deg", "surveys"."azimuth_deg")),
	CONSTRAINT "survey_inclination_range" CHECK ("surveys"."inclination_deg" between 0 and 180),
	CONSTRAINT "survey_azimuth_range" CHECK ("surveys"."azimuth_deg" >= 0 and "surveys"."azimuth_deg" < 360)
);
--> statement-breakpoint
CREATE TABLE "survey_settings" (
	"well_id" uuid PRIMARY KEY NOT NULL,
	"reference" jsonb,
	"vs_azimuth_deg" numeric(5, 2) DEFAULT 0 NOT NULL,
	"north_reference" text DEFAULT 'unknown' NOT NULL,
	CONSTRAINT "survey_vs_azimuth_range" CHECK ("survey_settings"."vs_azimuth_deg" >= 0 AND "survey_settings"."vs_azimuth_deg" < 360),
	CONSTRAINT "survey_north_reference" CHECK ("survey_settings"."north_reference" IN ('unknown','true','grid','magnetic'))
);
--> statement-breakpoint
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "survey_settings" ADD CONSTRAINT "survey_settings_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;