BEGIN;

CREATE TYPE media_type AS ENUM ('image', 'audio', 'video', '3d', 'ar');

CREATE TABLE artifact_media (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    artifact_id     UUID NOT NULL REFERENCES artifacts (id) ON DELETE CASCADE,
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    media_type      media_type NOT NULL,
    url             TEXT NOT NULL,
    thumbnail_url   TEXT,
    alt_text        TEXT,
    duration_sec    INT,
    file_size_bytes BIGINT,
    mime_type       TEXT,
    is_primary      BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order      INT NOT NULL DEFAULT 0,
    metadata        JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_artifact_media_artifact_id ON artifact_media (artifact_id);
CREATE INDEX idx_artifact_media_tenant_id ON artifact_media (tenant_id);

COMMIT;
