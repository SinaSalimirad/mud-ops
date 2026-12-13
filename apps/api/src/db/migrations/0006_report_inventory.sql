CREATE TABLE "sections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL REFERENCES "wells"("id"),
  "size" numeric NOT NULL,
  "type" "wellbore_section_type",
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "sections_id_well_id_unique" UNIQUE ("id", "well_id")
);
--> statement-breakpoint
CREATE TABLE "reports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL REFERENCES "wells"("id"),
  "report_no" integer NOT NULL,
  "report_date" date NOT NULL,
  "section_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "report_section_belongs_to_well_fk" FOREIGN KEY ("section_id", "well_id") REFERENCES "sections"("id", "well_id"),
  CONSTRAINT "report_well_id_report_date_unique" UNIQUE ("well_id", "report_date"),
  CONSTRAINT "report_well_id_report_no_unique" UNIQUE ("well_id", "report_no"),
  CONSTRAINT "report_report_no_positive" CHECK ("report_no" > 0)
);
--> statement-breakpoint
CREATE TABLE "product_inventory" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "report_id" uuid NOT NULL REFERENCES "reports"("id"),
  "project_product_id" uuid NOT NULL REFERENCES "project_products"("id"),
  "initial" integer DEFAULT 0 NOT NULL,
  "received" integer DEFAULT 0 NOT NULL,
  "used" integer DEFAULT 0 NOT NULL,
  "returned" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "product_inventory_report_id_project_product_id_unique" UNIQUE ("report_id", "project_product_id"),
  CONSTRAINT "product_inventory_initial_nonnegative" CHECK ("initial" >= 0),
  CONSTRAINT "product_inventory_received_nonnegative" CHECK ("received" >= 0),
  CONSTRAINT "product_inventory_used_nonnegative" CHECK ("used" >= 0),
  CONSTRAINT "product_inventory_returned_nonnegative" CHECK ("returned" >= 0)
);
