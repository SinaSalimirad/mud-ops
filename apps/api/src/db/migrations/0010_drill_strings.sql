CREATE TABLE "drill_strings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"name" varchar(128) NOT NULL,
	"bha_number" integer NOT NULL,
	"bottom_md_m" numeric(11, 4),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drill_string_well_name_unique" UNIQUE("well_id","name"),
	CONSTRAINT "drill_string_name_required" CHECK (btrim("drill_strings"."name") <> ''),
	CONSTRAINT "drill_string_bha_positive" CHECK ("drill_strings"."bha_number" > 0),
	CONSTRAINT "drill_string_depth_valid" CHECK ("drill_strings"."bottom_md_m" >= 0 AND "drill_strings"."bottom_md_m" < 'Infinity'::numeric)
);
--> statement-breakpoint
CREATE TABLE "drill_string_pipes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"drill_string_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"type" varchar(32) NOT NULL,
	"name" varchar(128) NOT NULL,
	"length_m" numeric(10, 4) NOT NULL,
	"od_inch" numeric(7, 4) NOT NULL,
	"id_inch" numeric(7, 4),
	"linear_weight_lb_ft" numeric(8, 4),
	"grade" varchar(64),
	"tool_joint_od_inch" numeric(7, 4),
	"tool_joint_id_inch" numeric(7, 4),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drill_pipe_string_position_unique" UNIQUE("drill_string_id","position"),
	CONSTRAINT "drill_pipe_position_positive" CHECK ("drill_string_pipes"."position" > 0),
	CONSTRAINT "drill_pipe_type_valid" CHECK ("drill_string_pipes"."type" IN ('drill-pipe', 'heavy-weight-drill-pipe', 'other')),
	CONSTRAINT "drill_pipe_name_required" CHECK (btrim("drill_string_pipes"."name") <> ''),
	CONSTRAINT "drill_pipe_length_positive" CHECK ("drill_string_pipes"."length_m" > 0 AND "drill_string_pipes"."length_m" < 'Infinity'::numeric),
	CONSTRAINT "drill_pipe_od_positive" CHECK ("drill_string_pipes"."od_inch" > 0 AND "drill_string_pipes"."od_inch" < 'Infinity'::numeric),
	CONSTRAINT "drill_pipe_id_valid" CHECK ("drill_string_pipes"."id_inch" > 0 AND "drill_string_pipes"."id_inch" < "drill_string_pipes"."od_inch"),
	CONSTRAINT "drill_pipe_weight_positive" CHECK ("drill_string_pipes"."linear_weight_lb_ft" > 0 AND "drill_string_pipes"."linear_weight_lb_ft" < 'Infinity'::numeric),
	CONSTRAINT "drill_pipe_joint_od_valid" CHECK ("drill_string_pipes"."tool_joint_od_inch" >= "drill_string_pipes"."od_inch" AND "drill_string_pipes"."tool_joint_od_inch" < 'Infinity'::numeric),
	CONSTRAINT "drill_pipe_joint_id_valid" CHECK ("drill_string_pipes"."tool_joint_id_inch" IS NULL OR ("drill_string_pipes"."tool_joint_od_inch" IS NOT NULL AND "drill_string_pipes"."tool_joint_id_inch" > 0 AND "drill_string_pipes"."tool_joint_id_inch" < "drill_string_pipes"."tool_joint_od_inch"))
);
--> statement-breakpoint
ALTER TABLE "drill_strings" ADD CONSTRAINT "drill_strings_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "drill_string_pipes" ADD CONSTRAINT "drill_string_pipes_drill_string_id_drill_strings_id_fk" FOREIGN KEY ("drill_string_id") REFERENCES "public"."drill_strings"("id") ON DELETE cascade ON UPDATE no action;