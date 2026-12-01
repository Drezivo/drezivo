-- Migrate only active staff-submitted reservations whose origin is backed by audit evidence.
-- The migration owner must see every tenant; a filtered backfill could misclassify storefronts.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = current_user AND (rolsuper OR rolbypassrls)) THEN
    RAISE EXCEPTION 'Staff reservation deadline migration requires a role that can read all tenants';
  END IF;
  IF EXISTS (
    SELECT 1 FROM reservation r
     WHERE r.status = 'pending_confirmation' AND r.hold_expires_at > statement_timestamp()
       AND NOT EXISTS (SELECT 1 FROM guest_access_token g WHERE g.tenant_id = r.tenant_id AND g.reservation_id = r.id)
       AND NOT EXISTS (SELECT 1 FROM audit_event a WHERE a.tenant_id = r.tenant_id AND a.entity_type = 'reservation'
         AND a.entity_id = r.id AND a.action = 'reservation.created' AND a.actor_kind = 'staff')
  ) THEN
    RAISE EXCEPTION 'Cannot classify every active reservation; review missing origin evidence before migration';
  END IF;
END;
$$;

WITH updated AS (
  UPDATE reservation r
     SET hold_expires_at = NULL, version = r.version + 1
   WHERE r.status = 'pending_confirmation' AND r.hold_expires_at > statement_timestamp()
     AND NOT EXISTS (SELECT 1 FROM guest_access_token g WHERE g.tenant_id = r.tenant_id AND g.reservation_id = r.id)
     AND EXISTS (SELECT 1 FROM audit_event a WHERE a.tenant_id = r.tenant_id AND a.entity_type = 'reservation'
       AND a.entity_id = r.id AND a.action = 'reservation.created' AND a.actor_kind = 'staff')
  RETURNING r.id, r.tenant_id, r.version
)
INSERT INTO audit_event (tenant_id, actor_kind, actor_key, action, entity_type, entity_id, redacted_summary, request_id, occurred_at, outcome)
SELECT tenant_id, 'system', 'migration:0101', 'reservation.staff_deadline_removed', 'reservation', id,
       jsonb_build_object('version', version), 'migration:0101', statement_timestamp(), 'succeeded'
  FROM updated;