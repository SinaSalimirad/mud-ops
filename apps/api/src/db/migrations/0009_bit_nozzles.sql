CREATE TABLE "bit_configurations" (
	"bha_component_id" uuid PRIMARY KEY NOT NULL,
	"bit_type" varchar(32),
	"manufacturer" varchar(128),
	"model" varchar(128),
	"known_tfa_in2" numeric(12, 6),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bit_configuration_type_check" CHECK ("bit_configurations"."bit_type" IN ('pdc', 'roller-cone', 'hybrid', 'other')),
	CONSTRAINT "bit_configuration_tfa_positive" CHECK ("bit_configurations"."known_tfa_in2" > 0 AND "bit_configurations"."known_tfa_in2" < 'Infinity'::numeric)
);
--> statement-breakpoint
CREATE TABLE "bit_nozzles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bha_component_id" uuid NOT NULL,
	"size_32nds" integer NOT NULL,
	"quantity" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bit_nozzle_component_size_unique" UNIQUE("bha_component_id","size_32nds"),
	CONSTRAINT "bit_nozzle_size_check" CHECK ("bit_nozzles"."size_32nds" BETWEEN 1 AND 128),
	CONSTRAINT "bit_nozzle_quantity_check" CHECK ("bit_nozzles"."quantity" BETWEEN 1 AND 100)
);
--> statement-breakpoint
ALTER TABLE "bit_configurations" ADD CONSTRAINT "bit_configuration_component_fk" FOREIGN KEY ("bha_component_id") REFERENCES "public"."bottom_hole_assemblies"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "bit_nozzles" ADD CONSTRAINT "bit_nozzle_configuration_fk" FOREIGN KEY ("bha_component_id") REFERENCES "public"."bit_configurations"("bha_component_id") ON DELETE cascade ON UPDATE no action;