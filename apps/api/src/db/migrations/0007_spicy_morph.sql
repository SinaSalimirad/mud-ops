-- Rename enum values in place so existing project/well statuses remain valid.
ALTER TYPE "public"."project_status" RENAME VALUE 'dropped' TO 'suspended';--> statement-breakpoint
ALTER TYPE "public"."project_status" RENAME VALUE 'plan' TO 'planned';--> statement-breakpoint
ALTER TYPE "public"."well_status" RENAME VALUE 'dropped' TO 'suspended';--> statement-breakpoint
ALTER TYPE "public"."well_status" RENAME VALUE 'plan' TO 'planned';--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "status" SET DEFAULT 'planned'::"public"."project_status";
