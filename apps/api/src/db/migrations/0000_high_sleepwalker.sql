CREATE TYPE "public"."project_currency" AS ENUM('USD', 'EUR', 'GBP', 'IRR', 'CNY', 'RUB');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('active', 'on hold', 'dropped', 'plan', 'completed');--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(64) NOT NULL,
	"status" "project_status" DEFAULT 'plan' NOT NULL,
	"field" varchar(64),
	"start_date" date,
	"end_date" date,
	"currency" "project_currency",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_dates_order" CHECK ("projects"."end_date" >= "projects"."start_date")
);
