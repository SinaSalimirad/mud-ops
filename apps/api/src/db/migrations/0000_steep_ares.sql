CREATE TYPE "public"."project_currency" AS ENUM('USD', 'EUR', 'GBP', 'IRR', 'CNY', 'RUB');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('active', 'on hold', 'suspended', 'planned', 'completed');--> statement-breakpoint
CREATE TYPE "public"."project_organization_role" AS ENUM('operator', 'contractor');--> statement-breakpoint
CREATE TYPE "public"."designation" AS ENUM('development', 'gas injection', 'key well', 'appraisal', 'water_injection', 'water_disposal', 'exploration', 'cuttings re-injection', 'workover', 'repairing', 're-entry', 'new leg', 'perforation', 'plugging');--> statement-breakpoint
CREATE TYPE "public"."rig_type" AS ENUM('onshore', 'offshore');--> statement-breakpoint
CREATE TYPE "public"."well_status" AS ENUM('active', 'on hold', 'suspended', 'planned', 'completed');--> statement-breakpoint
CREATE TYPE "public"."well_type" AS ENUM('vertical', 'directional');--> statement-breakpoint
CREATE TYPE "public"."wellbore_section_type" AS ENUM('Conductor', 'Casing', 'Liner', 'Open Hole');--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"avatar" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(64) NOT NULL,
	"status" "project_status" DEFAULT 'planned' NOT NULL,
	"field" varchar(64),
	"start_date" date,
	"end_date" date,
	"currency" "project_currency",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_dates_order" CHECK ("projects"."end_date" >= "projects"."start_date")
);
--> statement-breakpoint
CREATE TABLE "project_organizations" (
	"project_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"role" "project_organization_role" NOT NULL,
	CONSTRAINT "project_organizations_project_id_organization_id_role_pk" PRIMARY KEY("project_id","organization_id","role")
);
--> statement-breakpoint
CREATE TABLE "wells" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" varchar(64) NOT NULL,
	"designation" "designation",
	"well_type" "well_type" NOT NULL,
	"status" "well_status",
	"rig_name" varchar(64),
	"rig_type" "rig_type" NOT NULL,
	"water_depth" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wells_project_id_name_unique" UNIQUE("project_id","name"),
	CONSTRAINT "wells_water_depth_offshore_only" CHECK ("wells"."rig_type" = 'offshore' OR "wells"."water_depth" IS NULL),
	CONSTRAINT "wells_water_depth_non_negative" CHECK ("wells"."water_depth" >= 0)
);
--> statement-breakpoint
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
ALTER TABLE "project_organizations" ADD CONSTRAINT "project_organizations_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_organizations" ADD CONSTRAINT "project_organizations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wells" ADD CONSTRAINT "wells_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wellbore_geometries" ADD CONSTRAINT "wellbore_geometries_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wellbore_geometry_planned" ADD CONSTRAINT "wellbore_geometry_planned_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_organizations_organization_id_idx" ON "project_organizations" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "wellbore_geometries_well_depth_idx" ON "wellbore_geometries" USING btree ("well_id","top_md_m");--> statement-breakpoint
CREATE INDEX "wellbore_planned_well_depth_idx" ON "wellbore_geometry_planned" USING btree ("well_id","section_td_m");