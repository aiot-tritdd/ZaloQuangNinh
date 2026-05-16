BEGIN;

CREATE TABLE artifacts (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id           UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    collection_id       UUID REFERENCES collections (id) ON DELETE SET NULL,

    -- 15 Dublin Core columns
    dc_title            TEXT NOT NULL,
    dc_creator          TEXT,
    dc_subject          TEXT,
    dc_description      TEXT,
    dc_publisher        TEXT,
    dc_contributor      TEXT,
    dc_date             TEXT,
    dc_type             TEXT,
    dc_format           TEXT,
    dc_identifier       TEXT,
    dc_source           TEXT,
    dc_language         TEXT DEFAULT 'vi',
    dc_relation         TEXT,
    dc_coverage         TEXT,
    dc_rights           TEXT,

    -- Extended metadata
    lido_data           JSONB,
    cidoc_crm_data      JSONB,
    tags                TEXT[] NOT NULL DEFAULT '{}',

    is_published        BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order          INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_artifacts_tenant_id ON artifacts (tenant_id);
CREATE INDEX idx_artifacts_collection_id ON artifacts (collection_id);
CREATE INDEX idx_artifacts_tags ON artifacts USING GIN (tags);
CREATE INDEX idx_artifacts_lido_data ON artifacts USING GIN (lido_data);
CREATE INDEX idx_artifacts_cidoc_crm_data ON artifacts USING GIN (cidoc_crm_data);
CREATE INDEX idx_artifacts_dc_title_trgm ON artifacts USING GIN (dc_title gin_trgm_ops);

COMMIT;
