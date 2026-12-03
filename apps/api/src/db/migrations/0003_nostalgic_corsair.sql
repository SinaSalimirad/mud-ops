CREATE TYPE "public"."project_organization_role" AS ENUM('operator', 'contractor');--> statement-breakpoint
CREATE TABLE "project_organizations" (
	"project_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"role" "project_organization_role" NOT NULL,
	CONSTRAINT "project_organizations_project_id_organization_id_role_pk" PRIMARY KEY("project_id","organization_id","role")
);
--> statement-breakpoint
ALTER TABLE "project_organizations" ADD CONSTRAINT "project_organizations_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_organizations" ADD CONSTRAINT "project_organizations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_organizations_organization_id_idx" ON "project_organizations" USING btree ("organization_id");--> statement-breakpoint
-- Drizzle runs all statements in this migration inside one transaction.
-- Freeze legacy values and the directory while resolving and validating them.
LOCK TABLE "projects", "organizations" IN SHARE ROW EXCLUSIVE MODE;
--> statement-breakpoint
CREATE FUNCTION pg_temp.project_organization_name_parts(value text)
RETURNS text[] LANGUAGE sql IMMUTABLE AS $function$
  SELECT ARRAY(
    SELECT lower(regexp_replace(part, '^[[:space:]]+|[[:space:]]+$', '', 'g'))
    FROM unnest(string_to_array(value, ',')) WITH ORDINALITY AS pieces(part, position)
    ORDER BY position
  );
$function$;
--> statement-breakpoint
-- Count possible complete parses, capped at two. This supports names containing
-- commas but refuses to guess when both "A, B" and separate "A"/"B" exist.
-- Paths are stored per prefix; dynamic programming avoids exponential enumeration.
CREATE FUNCTION pg_temp.resolve_project_organizations(value text)
RETURNS uuid[] LANGUAGE plpgsql AS $function$
DECLARE
  parts text[];
  part_count integer;
  ways integer[];
  paths jsonb[];
  start_at integer;
  end_at integer;
  candidate record;
BEGIN
  IF value IS NULL OR value ~ '^[[:space:]]*$' THEN
    RETURN ARRAY[]::uuid[];
  END IF;
  parts := pg_temp.project_organization_name_parts(value);
  IF '' = ANY(parts) THEN
    RAISE EXCEPTION 'Empty comma-delimited name; manual correction required';
  END IF;
  part_count := cardinality(parts);
  ways := array_fill(0, ARRAY[part_count + 1], ARRAY[0]);
  paths := array_fill('[]'::jsonb, ARRAY[part_count + 1], ARRAY[0]);
  ways[0] := 1;
  FOR start_at IN 1..part_count LOOP
    IF ways[start_at - 1] = 0 THEN CONTINUE; END IF;
    FOR candidate IN
      SELECT id, pg_temp.project_organization_name_parts(name) AS tokens
      FROM organizations
      ORDER BY id
    LOOP
      end_at := start_at + cardinality(candidate.tokens) - 1;
      IF cardinality(candidate.tokens) > 0 AND NOT ('' = ANY(candidate.tokens))
        AND end_at <= part_count AND candidate.tokens = parts[start_at:end_at] THEN
        IF ways[end_at] = 0 THEN
          paths[end_at] := paths[start_at - 1] || to_jsonb(candidate.id);
        END IF;
        ways[end_at] := least(2, ways[end_at] + ways[start_at - 1]);
      END IF;
    END LOOP;
  END LOOP;
  IF ways[part_count] = 0 THEN
    RAISE EXCEPTION 'Unresolved organization name(s); no complete match in organizations';
  ELSIF ways[part_count] > 1 THEN
    RAISE EXCEPTION 'Ambiguous names or comma boundaries; multiple complete matches in organizations';
  END IF;
  RETURN ARRAY(SELECT item::uuid FROM jsonb_array_elements_text(paths[part_count]) AS items(item));
END;
$function$;
--> statement-breakpoint
CREATE TEMP TABLE resolved_project_organizations (
  project_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  role project_organization_role NOT NULL,
  PRIMARY KEY (project_id, organization_id, role)
) ON COMMIT DROP;
--> statement-breakpoint
DO $migration$
DECLARE
  legacy record;
  resolved uuid[];
  problems jsonb := '[]'::jsonb;
BEGIN
  FOR legacy IN
    SELECT p.id AS project_id, fields.role, fields.value
    FROM projects p
    CROSS JOIN LATERAL (VALUES
      ('operator'::project_organization_role, p.operators),
      ('contractor'::project_organization_role, p.contractors)
    ) AS fields(role, value)
    ORDER BY p.id, fields.role
  LOOP
    BEGIN
      resolved := pg_temp.resolve_project_organizations(legacy.value);
      INSERT INTO resolved_project_organizations (project_id, organization_id, role)
        SELECT legacy.project_id, organization_id, legacy.role
        FROM unnest(resolved) AS ids(organization_id)
        ON CONFLICT DO NOTHING; -- Repeated names within one role are one assignment.
    EXCEPTION WHEN raise_exception THEN
      problems := problems || jsonb_build_array(jsonb_build_object(
        'project_id', legacy.project_id, 'role', legacy.role,
        'legacy_value', legacy.value, 'reason', SQLERRM
      ));
    END;
  END LOOP;
  IF jsonb_array_length(problems) > 0 THEN
    RAISE EXCEPTION 'Project organization migration blocked: % problematic record(s)', jsonb_array_length(problems)
      USING DETAIL = problems::text,
      HINT = 'Correct the reported legacy values or organization directory, then rerun. No organizations are created automatically; the transaction preserves legacy columns and data.';
  END IF;
END;
$migration$;
--> statement-breakpoint
INSERT INTO project_organizations (project_id, organization_id, role)
  SELECT project_id, organization_id, role FROM resolved_project_organizations;
--> statement-breakpoint
DO $validation$
BEGIN
  IF EXISTS (
    (SELECT * FROM resolved_project_organizations EXCEPT SELECT * FROM project_organizations)
    UNION ALL
    (SELECT * FROM project_organizations EXCEPT SELECT * FROM resolved_project_organizations)
  ) THEN
    RAISE EXCEPTION 'Project organization migration validation failed; legacy columns retained';
  END IF;
END;
$validation$;
--> statement-breakpoint
DROP FUNCTION pg_temp.resolve_project_organizations(text);
--> statement-breakpoint
DROP FUNCTION pg_temp.project_organization_name_parts(text);
--> statement-breakpoint
ALTER TABLE "projects" DROP COLUMN "operators";
--> statement-breakpoint
ALTER TABLE "projects" DROP COLUMN "contractors";
