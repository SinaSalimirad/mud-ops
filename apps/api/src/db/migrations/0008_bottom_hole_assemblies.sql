CREATE TABLE "bottom_hole_assemblies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"position" integer NOT NULL,
	"name" varchar(255) NOT NULL,
	"length_m" numeric(10, 4) NOT NULL,
	"od_inch" numeric(7, 4) NOT NULL,
	"id_inch" numeric(7, 4),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bha_well_number_position_unique" UNIQUE("well_id","number","position"),
	CONSTRAINT "bha_number_positive" CHECK ("bottom_hole_assemblies"."number" > 0),
	CONSTRAINT "bha_name_required" CHECK (btrim("bottom_hole_assemblies"."name") <> ''),
	CONSTRAINT "bha_position_positive" CHECK ("bottom_hole_assemblies"."position" > 0),
	CONSTRAINT "bha_length_positive" CHECK ("bottom_hole_assemblies"."length_m" > 0 AND "bottom_hole_assemblies"."length_m" < 'Infinity'::numeric),
	CONSTRAINT "bha_od_positive" CHECK ("bottom_hole_assemblies"."od_inch" > 0 AND "bottom_hole_assemblies"."od_inch" < 'Infinity'::numeric),
	CONSTRAINT "bha_valid_id" CHECK (
        "bottom_hole_assemblies"."id_inch" IS NULL OR (
          "bottom_hole_assemblies"."id_inch" >= 0 AND
          "bottom_hole_assemblies"."id_inch" < "bottom_hole_assemblies"."od_inch"
        )
      )
);
--> statement-breakpoint
ALTER TABLE "bottom_hole_assemblies" ADD CONSTRAINT "bottom_hole_assemblies_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;