CREATE TYPE "public"."unit_concentration" AS ENUM('lb/bbl', 'kg/m3');--> statement-breakpoint
CREATE TYPE "public"."unit_flow_rate" AS ENUM('m3/min', 'L/min', 'gal/min');--> statement-breakpoint
CREATE TYPE "public"."unit_length" AS ENUM('m', 'ft');--> statement-breakpoint
CREATE TYPE "public"."unit_mud_weight" AS ENUM('ppg', 'kg/m3', 'sg');--> statement-breakpoint
CREATE TYPE "public"."unit_pressure" AS ENUM('psi', 'kPa', 'bar');--> statement-breakpoint
CREATE TYPE "public"."unit_temperature" AS ENUM('C', 'F');--> statement-breakpoint
CREATE TYPE "public"."unit_viscosity" AS ENUM('s/qt', 's/L');--> statement-breakpoint
CREATE TYPE "public"."unit_volume" AS ENUM('bbl', 'm3');--> statement-breakpoint
CREATE TABLE "well_units" (
	"well_id" uuid PRIMARY KEY NOT NULL,
	"volume" "unit_volume" DEFAULT 'm3' NOT NULL,
	"mud_weight" "unit_mud_weight" DEFAULT 'kg/m3' NOT NULL,
	"temperature" "unit_temperature" DEFAULT 'C' NOT NULL,
	"pressure" "unit_pressure" DEFAULT 'kPa' NOT NULL,
	"flow_rate" "unit_flow_rate" DEFAULT 'm3/min' NOT NULL,
	"concentration" "unit_concentration" DEFAULT 'kg/m3' NOT NULL,
	"length" "unit_length" DEFAULT 'm' NOT NULL,
	"viscosity" "unit_viscosity" DEFAULT 's/qt' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "well_units" ADD CONSTRAINT "well_units_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE cascade ON UPDATE no action;