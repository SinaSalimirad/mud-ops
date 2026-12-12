ALTER TABLE "wellbore_geometries" ALTER COLUMN "top_md_m" SET DATA TYPE numeric(11, 4);--> statement-breakpoint
ALTER TABLE "wellbore_geometries" ALTER COLUMN "bottom_md_m" SET DATA TYPE numeric(11, 4);--> statement-breakpoint
ALTER TABLE "wellbore_geometries" ALTER COLUMN "linear_weight_lb_ft" SET DATA TYPE numeric(8, 4);--> statement-breakpoint
ALTER TABLE "wellbore_geometry_planned" ALTER COLUMN "section_td_m" SET DATA TYPE numeric(11, 4);
