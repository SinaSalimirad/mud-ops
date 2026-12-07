ALTER TYPE "public"."unit_volume" ADD VALUE 'L';--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "mud_weight" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "mud_weight" SET DEFAULT 'pcf'::text;--> statement-breakpoint
DROP TYPE "public"."unit_mud_weight";--> statement-breakpoint
CREATE TYPE "public"."unit_mud_weight" AS ENUM('pcf', 'ppg', 'sg', 'kg/m3');--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "mud_weight" SET DEFAULT 'pcf'::"public"."unit_mud_weight";--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "mud_weight" SET DATA TYPE "public"."unit_mud_weight" USING "mud_weight"::"public"."unit_mud_weight";--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "pressure" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "pressure" SET DEFAULT 'psi'::text;--> statement-breakpoint
DROP TYPE "public"."unit_pressure";--> statement-breakpoint
CREATE TYPE "public"."unit_pressure" AS ENUM('psi', 'bar', 'kPa', 'MPa', 'k/cm2');--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "pressure" SET DEFAULT 'psi'::"public"."unit_pressure";--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "pressure" SET DATA TYPE "public"."unit_pressure" USING "pressure"::"public"."unit_pressure";--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "volume" SET DEFAULT 'bbl';--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "temperature" SET DEFAULT 'F';--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "flow_rate" SET DEFAULT 'gal/min';--> statement-breakpoint
ALTER TABLE "well_units" ALTER COLUMN "concentration" SET DEFAULT 'lb/bbl';