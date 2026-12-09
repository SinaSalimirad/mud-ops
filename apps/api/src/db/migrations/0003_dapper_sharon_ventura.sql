CREATE TYPE "public"."product_unit" AS ENUM('kg', 'lb', 'mt', 'gal', 'l', 'm3', 'bbl', 'bulk', 'drum', 'can', 'sxs', 'bb', 'equipment');--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"unit" "product_unit" NOT NULL,
	"size" numeric(6, 3) NOT NULL,
	"specific_gravity" numeric(6, 3),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_size_positive" CHECK ("products"."size" IS NULL OR "products"."size" > 0),
	CONSTRAINT "product_sg_positive" CHECK ("products"."specific_gravity" IS NULL OR "products"."specific_gravity" > 0),
	CONSTRAINT "product_equipment_measures" CHECK ("products"."unit" <> 'equipment' OR ("products"."size" = trunc("products"."size") AND "products"."specific_gravity" IS NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "product_unique" ON "products" USING btree (lower("name"),"unit",coalesce("size", -1),coalesce("specific_gravity", -1));