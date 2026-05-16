BEGIN;

CREATE TABLE beacon_devices (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    uuid            UUID NOT NULL,
    major           INT NOT NULL,
    minor           INT NOT NULL,
    label           TEXT,
    location_desc   TEXT,
    floor           INT,
    latitude        DOUBLE PRECISION,
    longitude       DOUBLE PRECISION,
    battery_pct     SMALLINT,
    last_seen_at    TIMESTAMPTZ,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, uuid, major, minor)
);

CREATE INDEX idx_beacon_devices_tenant_id ON beacon_devices (tenant_id);

-- Wire back the FK from exhibition_stops now that beacon_devices exists
ALTER TABLE exhibition_stops
    ADD CONSTRAINT fk_exhibition_stops_beacon_id
    FOREIGN KEY (beacon_id) REFERENCES beacon_devices (id) ON DELETE SET NULL;

COMMIT;
