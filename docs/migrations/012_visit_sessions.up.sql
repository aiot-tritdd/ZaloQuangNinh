BEGIN;

CREATE TABLE visit_sessions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    visitor_id      UUID REFERENCES visitors (id) ON DELETE SET NULL,
    exhibition_id   UUID REFERENCES exhibitions (id) ON DELETE SET NULL,
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at        TIMESTAMPTZ,
    duration_sec    INT GENERATED ALWAYS AS (
                        EXTRACT(EPOCH FROM (ended_at - started_at))::INT
                    ) STORED,
    locale          TEXT DEFAULT 'vi',
    device_type     TEXT,
    app_version     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_visit_sessions_tenant_id ON visit_sessions (tenant_id);
CREATE INDEX idx_visit_sessions_visitor_id ON visit_sessions (visitor_id);
CREATE INDEX idx_visit_sessions_started_at ON visit_sessions (started_at);

COMMIT;
