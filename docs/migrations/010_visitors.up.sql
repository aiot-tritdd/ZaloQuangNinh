BEGIN;

-- Personal data columns use pd_ prefix per Vietnamese Decree 13/2023 convention
CREATE TABLE visitors (
    id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id                   UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,

    -- Personal data fields (Decree 13/2023)
    pd_full_name                TEXT,
    pd_email                    TEXT,
    pd_phone                    TEXT,
    pd_date_of_birth            DATE,
    pd_nationality              TEXT,
    pd_id_number                TEXT,

    -- Consent tracking
    consent_given               BOOLEAN NOT NULL DEFAULT FALSE,
    consent_given_at            TIMESTAMPTZ,
    consent_version             TEXT,
    consent_ip                  INET,

    -- Non-personal fields
    device_fingerprint          TEXT,
    preferred_locale            TEXT DEFAULT 'vi',

    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_visitors_tenant_id ON visitors (tenant_id);
CREATE INDEX idx_visitors_pd_email ON visitors (tenant_id, pd_email) WHERE pd_email IS NOT NULL;

COMMIT;
