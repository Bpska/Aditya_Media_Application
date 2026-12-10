-- Full-text search for articles and villages.
-- Run this once after `prisma migrate dev` / `prisma db push` adds the
-- `searchVector tsvector` columns (schema.prisma), e.g.:
--   psql "$DATABASE_URL" -f prisma/sql/001_fulltext.sql
-- Safe to re-run (CREATE OR REPLACE / IF NOT EXISTS throughout).

CREATE OR REPLACE FUNCTION articles_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW."searchVector" :=
    setweight(to_tsvector('simple', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW.summary, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW.body, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_articles_search_vector ON articles;
CREATE TRIGGER trg_articles_search_vector
  BEFORE INSERT OR UPDATE OF title, summary, body ON articles
  FOR EACH ROW EXECUTE FUNCTION articles_search_vector_update();

CREATE INDEX IF NOT EXISTS articles_search_vector_idx ON articles USING GIN ("searchVector");

UPDATE articles SET title = title; -- backfill existing rows through the trigger

CREATE OR REPLACE FUNCTION villages_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW."searchVector" :=
    setweight(to_tsvector('simple', coalesce(NEW.name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW.pin, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW."policeStation", '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW.district, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_villages_search_vector ON villages;
CREATE TRIGGER trg_villages_search_vector
  BEFORE INSERT OR UPDATE OF name, pin, "policeStation", district ON villages
  FOR EACH ROW EXECUTE FUNCTION villages_search_vector_update();

CREATE INDEX IF NOT EXISTS villages_search_vector_idx ON villages USING GIN ("searchVector");

UPDATE villages SET name = name; -- backfill existing rows through the trigger
