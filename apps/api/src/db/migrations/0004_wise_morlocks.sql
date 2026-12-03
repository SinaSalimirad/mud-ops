CREATE TYPE "public"."designation" AS ENUM('development', 'gas injection', 'key well', 'appraisal', 'water_injection', 'water_disposal', 'exploration', 'cuttings re-injection', 'workover', 'repairing', 're-entry', 'new leg', 'perforation', 'plugging');--> statement-breakpoint
CREATE TYPE "public"."rig_type" AS ENUM('onshore', 'offshore');--> statement-breakpoint
CREATE TYPE "public"."well_status" AS ENUM('active', 'on hold', 'dropped', 'plan', 'completed');--> statement-breakpoint
CREATE TYPE "public"."well_type" AS ENUM('vertical', 'directional');--> statement-breakpoint
CREATE TABLE "wells" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" varchar(64) NOT NULL,
	"designation" "designation" NOT NULL,
	"well_type" "well_type" NOT NULL,
	"status" "well_status",
	"rig_name" varchar(64) NOT NULL,
	"rig_type" "rig_type" NOT NULL,
	"water_depth" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wells_project_id_name_unique" UNIQUE("project_id","name"),
	CONSTRAINT "wells_water_depth_offshore_only" CHECK ("wells"."rig_type" = 'offshore' OR "wells"."water_depth" IS NULL),
	CONSTRAINT "wells_water_depth_non_negative" CHECK ("wells"."water_depth" >= 0)
);
--> statement-breakpoint
ALTER TABLE "wells" ADD CONSTRAINT "wells_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;