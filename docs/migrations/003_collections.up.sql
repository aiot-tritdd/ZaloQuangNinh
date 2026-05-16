BEGIN;

-- LIDO E78 Curated Holding
CREATE TABLE collections (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    lido_record_id  TEXT,
    slug            TEXT NOT NULL,
    name            TEXT NOT NULL,
    description     TEXT,
    parent_id       UUID REFERENCES collections (id) ON DELETE SET NULL,
    sort_order      INT NOT NULL DEFAULT 0,
    is_published    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, slug)
);

CREATE INDEX idx_collections_tenant_id ON collections (tenant_id);
CREATE INDEX idx_collections_parent_id ON collections (parent_id);

COMMIT;
