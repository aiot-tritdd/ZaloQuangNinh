BEGIN;

CREATE TABLE exhibition_stops (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exhibition_id   UUID NOT NULL REFERENCES exhibitions (id) ON DELETE CASCADE,
    artifact_id     UUID NOT NULL REFERENCES artifacts (id) ON DELETE CASCADE,
    beacon_id       UUID,  -- FK added after beacon_devices migration via 015
    stop_number     INT NOT NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (exhibition_id, stop_number)
);

CREATE INDEX idx_exhibition_stops_exhibition_id ON exhibition_stops (exhibition_id);
CREATE INDEX idx_exhibition_stops_artifact_id ON exhibition_stops (artifact_id);

COMMIT;
