CREATE TABLE "sections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "size" numeric NOT NULL,
  "type" "wellbore_section_type",
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "sections_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "wells"("id"),
  CONSTRAINT "sections_id_well_id_unique" UNIQUE ("id", "well_id")
);
--> statement-breakpoint
CREATE TABLE "reports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "report_no" integer NOT NULL,
  "report_date" date NOT NULL,
  "section_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "reports_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "wells"("id"),
  CONSTRAINT "report_section_belongs_to_well_fk" FOREIGN KEY ("section_id", "well_id") REFERENCES "sections"("id", "well_id"),
  CONSTRAINT "report_well_id_report_date_unique" UNIQUE ("well_id", "report_date"),
  CONSTRAINT "report_well_id_report_no_unique" UNIQUE ("well_id", "report_no"),
  CONSTRAINT "report_report_no_positive" CHECK ("report_no" > 0)
);
--> statement-breakpoint
CREATE TABLE "product_inventory" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "report_id" uuid NOT NULL,
  "project_product_id" uuid NOT NULL,
  "initial" integer DEFAULT 0 NOT NULL,
  "received" integer DEFAULT 0 NOT NULL,
  "used" integer DEFAULT 0 NOT NULL,
  "returned" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "product_inventory_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "reports"("id"),
  CONSTRAINT "product_inventory_project_product_id_project_products_id_fk" FOREIGN KEY ("project_product_id") REFERENCES "project_products"("id"),
  CONSTRAINT "product_inventory_report_id_project_product_id_unique" UNIQUE ("report_id", "project_product_id"),
  CONSTRAINT "product_inventory_initial_nonnegative" CHECK ("initial" >= 0),
  CONSTRAINT "product_inventory_received_nonnegative" CHECK ("received" >= 0),
  CONSTRAINT "product_inventory_used_nonnegative" CHECK ("used" >= 0),
  CONSTRAINT "product_inventory_returned_nonnegative" CHECK ("returned" >= 0)
);
