BEGIN;

CREATE TABLE beacon_events (
    id              UUID NOT NULL DEFAULT uuid_generate_v4(),
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    session_id      UUID REFERENCES visit_sessions (id) ON DELETE SET NULL,
    beacon_id       UUID REFERENCES beacon_devices (id) ON DELETE SET NULL,
    event_type      TEXT NOT NULL CHECK (event_type IN ('enter', 'exit', 'ranging')),
    rssi            SMALLINT,
    distance_m      NUMERIC(6,2),
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, occurred_at)
) PARTITION BY RANGE (occurred_at);

CREATE INDEX idx_beacon_events_tenant_id ON beacon_events (tenant_id, occurred_at);
CREATE INDEX idx_beacon_events_session_id ON beacon_events (session_id, occurred_at);

-- Pre-create monthly partitions for 2025-01 through 2026-12
CREATE TABLE beacon_events_2025_01 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
CREATE TABLE beacon_events_2025_02 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');
CREATE TABLE beacon_events_2025_03 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-03-01') TO ('2025-04-01');
CREATE TABLE beacon_events_2025_04 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-04-01') TO ('2025-05-01');
CREATE TABLE beacon_events_2025_05 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-05-01') TO ('2025-06-01');
CREATE TABLE beacon_events_2025_06 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-06-01') TO ('2025-07-01');
CREATE TABLE beacon_events_2025_07 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-07-01') TO ('2025-08-01');
CREATE TABLE beacon_events_2025_08 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-08-01') TO ('2025-09-01');
CREATE TABLE beacon_events_2025_09 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-09-01') TO ('2025-10-01');
CREATE TABLE beacon_events_2025_10 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
CREATE TABLE beacon_events_2025_11 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-11-01') TO ('2025-12-01');
CREATE TABLE beacon_events_2025_12 PARTITION OF beacon_events
    FOR VALUES FROM ('2025-12-01') TO ('2026-01-01');
CREATE TABLE beacon_events_2026_01 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE beacon_events_2026_02 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
CREATE TABLE beacon_events_2026_03 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');
CREATE TABLE beacon_events_2026_04 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
CREATE TABLE beacon_events_2026_05 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE beacon_events_2026_06 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
CREATE TABLE beacon_events_2026_07 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');
CREATE TABLE beacon_events_2026_08 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');
CREATE TABLE beacon_events_2026_09 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');
CREATE TABLE beacon_events_2026_10 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE beacon_events_2026_11 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE beacon_events_2026_12 PARTITION OF beacon_events
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

COMMIT;
