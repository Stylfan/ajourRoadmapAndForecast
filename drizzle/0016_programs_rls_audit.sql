-- Security for the program tables (docs/adr/0015): the grant, forced RLS
-- on org_id and an audit trigger, exactly as for every other product table.
-- Deleting a workspace or a program cascades through the foreign keys.

GRANT SELECT, INSERT, UPDATE, DELETE ON
  "program_settings", "program_sizes", "program_milestones"
TO ajour_app;
--> statement-breakpoint

ALTER TABLE "program_settings" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "program_settings" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "program_sizes" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "program_sizes" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "program_milestones" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "program_milestones" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint

CREATE POLICY app_tenant_program_settings ON "program_settings" FOR ALL TO ajour_app
  USING (org_id = app_current_org_id()) WITH CHECK (org_id = app_current_org_id());
--> statement-breakpoint
CREATE POLICY app_tenant_program_sizes ON "program_sizes" FOR ALL TO ajour_app
  USING (org_id = app_current_org_id()) WITH CHECK (org_id = app_current_org_id());
--> statement-breakpoint
CREATE POLICY app_tenant_program_milestones ON "program_milestones" FOR ALL TO ajour_app
  USING (org_id = app_current_org_id()) WITH CHECK (org_id = app_current_org_id());
--> statement-breakpoint

CREATE TRIGGER audit_program_settings
  AFTER INSERT OR UPDATE OR DELETE ON "program_settings"
  FOR EACH ROW EXECUTE FUNCTION audit_row_change();
--> statement-breakpoint
CREATE TRIGGER audit_program_sizes
  AFTER INSERT OR UPDATE OR DELETE ON "program_sizes"
  FOR EACH ROW EXECUTE FUNCTION audit_row_change();
--> statement-breakpoint
CREATE TRIGGER audit_program_milestones
  AFTER INSERT OR UPDATE OR DELETE ON "program_milestones"
  FOR EACH ROW EXECUTE FUNCTION audit_row_change();
