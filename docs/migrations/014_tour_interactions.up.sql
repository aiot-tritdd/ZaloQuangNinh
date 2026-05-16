BEGIN;

CREATE TABLE tour_interactions (
    id              UUID NOT NULL DEFAULT uuid_generate_v4(),
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    session_id      UUID REFERENCES visit_sessions (id) ON DELETE SET NULL,
    artifact_id     UUID REFERENCES artifacts (id) ON DELETE SET NULL,
    stop_id         UUID REFERENCES exhibition_stops (id) ON DELETE SET NULL,
    action          TEXT NOT NULL CHECK (action IN ('view', 'audio_play', 'audio_pause', 'audio_complete', 'ar_launch', '3d_view', 'share', 'bookmark')),
    duration_sec    INT,
    metadata        JSONB,
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, occurred_at)
) PARTITION BY RANGE (occurred_at);

CREATE INDEX idx_tour_interactions_tenant_id ON tour_interactions (tenant_id, occurred_at);
CREATE INDEX idx_tour_interactions_session_id ON tour_interactions (session_id, occurred_at);
CREATE INDEX idx_tour_interactions_artifact_id ON tour_interactions (artifact_id, occurred_at);

-- Pre-create monthly partitions 2025-01 through 2026-12
CREATE TABLE tour_interactions_2025_01 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
CREATE TABLE tour_interactions_2025_02 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');
CREATE TABLE tour_interactions_2025_03 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-03-01') TO ('2025-04-01');
CREATE TABLE tour_interactions_2025_04 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-04-01') TO ('2025-05-01');
CREATE TABLE tour_interactions_2025_05 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-05-01') TO ('2025-06-01');
CREATE TABLE tour_interactions_2025_06 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-06-01') TO ('2025-07-01');
CREATE TABLE tour_interactions_2025_07 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-07-01') TO ('2025-08-01');
CREATE TABLE tour_interactions_2025_08 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-08-01') TO ('2025-09-01');
CREATE TABLE tour_interactions_2025_09 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-09-01') TO ('2025-10-01');
CREATE TABLE tour_interactions_2025_10 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
CREATE TABLE tour_interactions_2025_11 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-11-01') TO ('2025-12-01');
CREATE TABLE tour_interactions_2025_12 PARTITION OF tour_interactions
    FOR VALUES FROM ('2025-12-01') TO ('2026-01-01');
CREATE TABLE tour_interactions_2026_01 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE tour_interactions_2026_02 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
CREATE TABLE tour_interactions_2026_03 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');
CREATE TABLE tour_interactions_2026_04 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
CREATE TABLE tour_interactions_2026_05 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE tour_interactions_2026_06 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
CREATE TABLE tour_interactions_2026_07 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');
CREATE TABLE tour_interactions_2026_08 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');
CREATE TABLE tour_interactions_2026_09 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');
CREATE TABLE tour_interactions_2026_10 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE tour_interactions_2026_11 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE tour_interactions_2026_12 PARTITION OF tour_interactions
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

COMMIT;
