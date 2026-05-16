BEGIN;

-- Append-only audit trail — DELETE and UPDATE are revoked from PUBLIC
CREATE TABLE personal_data_consent_log (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    visitor_id      UUID REFERENCES visitors (id) ON DELETE SET NULL,
    action          TEXT NOT NULL CHECK (action IN ('grant', 'revoke', 'update')),
    consent_version TEXT NOT NULL,
    ip_address      INET,
    user_agent      TEXT,
    payload         JSONB,
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pdcl_tenant_id ON personal_data_consent_log (tenant_id);
CREATE INDEX idx_pdcl_visitor_id ON personal_data_consent_log (visitor_id);
CREATE INDEX idx_pdcl_occurred_at ON personal_data_consent_log (occurred_at);

-- Enforce append-only: no DELETE or UPDATE from any role including PUBLIC
REVOKE DELETE, UPDATE ON personal_data_consent_log FROM PUBLIC;

COMMIT;
