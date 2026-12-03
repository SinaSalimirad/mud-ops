CREATE TYPE "public"."wellbore_section_type" AS ENUM('Conductor', 'Casing', 'Liner', 'Open Hole');--> statement-breakpoint
CREATE TABLE "wellbore_geometries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"section_type" "wellbore_section_type" NOT NULL,
	"top_md_m" numeric(10, 3) NOT NULL,
	"bottom_md_m" numeric(10, 3) NOT NULL,
	"od_inch" numeric(7, 4),
	"bore_diameter_inch" numeric(7, 4) NOT NULL,
	"linear_weight_lb_ft" numeric(6, 2),
	"grade" varchar(32),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wellbore_top_md_check" CHECK ("wellbore_geometries"."top_md_m" >= 0),
	CONSTRAINT "wellbore_finite_measurements_check" CHECK ('NaN'::numeric NOT IN (
        "wellbore_geometries"."top_md_m", "wellbore_geometries"."bottom_md_m", "wellbore_geometries"."od_inch",
        "wellbore_geometries"."bore_diameter_inch", "wellbore_geometries"."linear_weight_lb_ft"
      )),
	CONSTRAINT "wellbore_bottom_md_check" CHECK ("wellbore_geometries"."bottom_md_m" > "wellbore_geometries"."top_md_m"),
	CONSTRAINT "wellbore_bore_diameter_check" CHECK ("wellbore_geometries"."bore_diameter_inch" > 0),
	CONSTRAINT "wellbore_linear_weight_check" CHECK ("wellbore_geometries"."linear_weight_lb_ft" > 0),
	CONSTRAINT "wellbore_section_dimensions_check" CHECK (
        (
          "wellbore_geometries"."section_type" = 'Open Hole'
          AND "wellbore_geometries"."od_inch" IS NULL
          AND "wellbore_geometries"."linear_weight_lb_ft" IS NULL
          AND "wellbore_geometries"."grade" IS NULL
        )
        OR (
          "wellbore_geometries"."section_type" <> 'Open Hole'
          AND "wellbore_geometries"."od_inch" IS NOT NULL
          AND "wellbore_geometries"."od_inch" > "wellbore_geometries"."bore_diameter_inch"
        )
      )
);
--> statement-breakpoint
CREATE TABLE "wellbore_geometry_planned" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"section_size_inch" numeric(7, 4) NOT NULL,
	"casing_size_inch" numeric(7, 4),
	"section_td_m" numeric(10, 3) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wellbore_planned_section_size_check" CHECK ("wellbore_geometry_planned"."section_size_inch" > 0),
	CONSTRAINT "wellbore_planned_section_td_check" CHECK ("wellbore_geometry_planned"."section_td_m" > 0),
	CONSTRAINT "wellbore_planned_finite_measurements_check" CHECK ('NaN'::numeric NOT IN (
        "wellbore_geometry_planned"."section_size_inch", "wellbore_geometry_planned"."casing_size_inch", "wellbore_geometry_planned"."section_td_m"
      )),
	CONSTRAINT "wellbore_planned_casing_size_check" CHECK (
        "wellbore_geometry_planned"."casing_size_inch" IS NULL
        OR (
          "wellbore_geometry_planned"."casing_size_inch" > 0
          AND "wellbore_geometry_planned"."casing_size_inch" < "wellbore_geometry_planned"."section_size_inch"
        )
      )
);
--> statement-breakpoint
ALTER TABLE "wellbore_geometries" ADD CONSTRAINT "wellbore_geometries_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wellbore_geometry_planned" ADD CONSTRAINT "wellbore_geometry_planned_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wellbore_geometries_well_depth_idx" ON "wellbore_geometries" USING btree ("well_id","top_md_m");--> statement-breakpoint
CREATE INDEX "wellbore_planned_well_depth_idx" ON "wellbore_geometry_planned" USING btree ("well_id","section_td_m");