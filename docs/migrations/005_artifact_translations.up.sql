BEGIN;

CREATE TABLE artifact_translations (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    artifact_id UUID NOT NULL REFERENCES artifacts (id) ON DELETE CASCADE,
    locale      TEXT NOT NULL CHECK (locale IN ('vi', 'en', 'zh', 'fr', 'ko')),
    title       TEXT NOT NULL,
    description TEXT,
    provenance  TEXT,
    search_vec  TSVECTOR,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (artifact_id, locale)
);

CREATE INDEX idx_artifact_translations_artifact_id ON artifact_translations (artifact_id);
CREATE INDEX idx_artifact_translations_search_vec ON artifact_translations USING GIN (search_vec);

CREATE OR REPLACE FUNCTION artifact_translations_search_vec_update()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vec :=
        setweight(to_tsvector('simple', unaccent(coalesce(NEW.title, ''))), 'A') ||
        setweight(to_tsvector('simple', unaccent(coalesce(NEW.description, ''))), 'B') ||
        setweight(to_tsvector('simple', unaccent(coalesce(NEW.provenance, ''))), 'C');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_artifact_translations_search_vec
BEFORE INSERT OR UPDATE ON artifact_translations
FOR EACH ROW EXECUTE FUNCTION artifact_translations_search_vec_update();

COMMIT;
