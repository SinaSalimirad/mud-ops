-- The earlier local pump migrations already installed this schema.
DO $$
BEGIN
IF to_regclass('public.pumps') IS NOT NULL THEN
  IF (SELECT count(*) FROM pg_constraint WHERE conrelid='public.pumps'::regclass
      AND conname IN ('pumps_well_id_wells_id_fk','pumps_well_id_number_unique',
        'pumps_number_positive','pumps_efficiency_range','pumps_stroke_length_positive',
        'pumps_liner_diameter_positive','pumps_rod_diameter_by_type')) <> 7 THEN
    RAISE EXCEPTION 'Existing pumps table has a different schema. Review before migrating.';
  END IF;
  RETURN;
END IF;
CREATE TYPE "public"."pump_type" AS ENUM('triplex', 'duplex');
CREATE TABLE "pumps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"type" "pump_type" NOT NULL,
	"model" varchar(128),
	"efficiency" numeric(5, 2) NOT NULL,
	"stroke_length" numeric(8, 2) NOT NULL,
	"liner_diameter" numeric(8, 2) NOT NULL,
	"rod_diameter" numeric(8, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pumps_well_id_number_unique" UNIQUE("well_id","number"),
	CONSTRAINT "pumps_number_positive" CHECK ("pumps"."number" > 0),
	CONSTRAINT "pumps_efficiency_range" CHECK ("pumps"."efficiency" between 0 and 100),
	CONSTRAINT "pumps_stroke_length_positive" CHECK ("pumps"."stroke_length" > 0 and "pumps"."stroke_length" <> 'NaN'::numeric),
	CONSTRAINT "pumps_liner_diameter_positive" CHECK ("pumps"."liner_diameter" > 0 and "pumps"."liner_diameter" <> 'NaN'::numeric),
	CONSTRAINT "pumps_rod_diameter_by_type" CHECK (("pumps"."type" = 'triplex' and "pumps"."rod_diameter" is null)
        or ("pumps"."type" = 'duplex'
          and "pumps"."rod_diameter" is not null
          and "pumps"."rod_diameter" > 0
          and "pumps"."rod_diameter" < "pumps"."liner_diameter"))
);

ALTER TABLE "pumps" ADD CONSTRAINT "pumps_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;
END $$;
