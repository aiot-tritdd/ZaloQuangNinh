BEGIN;

-- ============================================================
-- Row-Level Security for all tenant-scoped tables
-- The app sets: SET app.tenant_id = '<uuid>';
-- before any query so policies evaluate against that GUC.
-- ============================================================

-- collections
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON collections
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- artifacts
ALTER TABLE artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE artifacts FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON artifacts
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- artifact_media
ALTER TABLE artifact_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE artifact_media FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON artifact_media
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- exhibitions
ALTER TABLE exhibitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exhibitions FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON exhibitions
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- beacon_devices
ALTER TABLE beacon_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE beacon_devices FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON beacon_devices
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- visitors
ALTER TABLE visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitors FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON visitors
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- personal_data_consent_log
ALTER TABLE personal_data_consent_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_data_consent_log FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON personal_data_consent_log
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- visit_sessions
ALTER TABLE visit_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE visit_sessions FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON visit_sessions
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- beacon_events (partitioned — policy on parent applies to all partitions)
ALTER TABLE beacon_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE beacon_events FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON beacon_events
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

-- tour_interactions (partitioned)
ALTER TABLE tour_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tour_interactions FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON tour_interactions
    USING (tenant_id = current_setting('app.tenant_id', true)::UUID);

COMMIT;
