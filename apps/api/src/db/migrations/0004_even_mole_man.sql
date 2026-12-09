CREATE TYPE "public"."project_product_origin" AS ENUM('foreign', 'local');--> statement-breakpoint

-- Upgrade the earlier project-price table when it already exists locally.
-- No origin is guessed for existing rows: NOT NULL prevents that upgrade
-- until those records have an explicit origin.
DO $$
BEGIN
  IF to_regclass('public.project_products') IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'project_products' AND column_name = 'origin'
  ) THEN
    ALTER TABLE "project_products" ADD COLUMN "origin" "project_product_origin" NOT NULL;
    ALTER TABLE "project_products" ALTER COLUMN "price" TYPE numeric(14, 5);
    ALTER TABLE "project_products" DROP CONSTRAINT IF EXISTS "project_product_price_non_negative";
    ALTER TABLE "project_products" ADD CONSTRAINT "project_product_price_positive" CHECK ("price" > 0);
    ALTER TABLE "project_products" ADD CONSTRAINT "project_product_project_id_product_id_unique" UNIQUE ("project_id", "product_id");
    DROP INDEX IF EXISTS "project_product_unique";
  END IF;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"origin" "project_product_origin" NOT NULL,
	"price" numeric(14, 5),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_product_project_id_product_id_unique" UNIQUE("project_id","product_id"),
	CONSTRAINT "project_product_price_positive" CHECK ("project_products"."price" > 0)
);
--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.project_products'::regclass AND conname = 'project_products_project_id_projects_id_fk') THEN ALTER TABLE "project_products" ADD CONSTRAINT "project_products_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.project_products'::regclass AND conname = 'project_products_product_id_products_id_fk') THEN ALTER TABLE "project_products" ADD CONSTRAINT "project_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action; END IF; END $$;
