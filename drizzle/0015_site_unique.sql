-- LE SITE MODERNE DEVIENT LE SITE. L'ancienne page d'accueil (site
-- classique) et ses sections sont supprimées ; la page « accueil-moderne »
-- devient la page d'accueil. Ne fait rien sur une base qui n'a pas de page
-- moderne (rien ne serait servi à la place).
--
-- Filet : tout ce qui est supprimé est d'abord recopié, en JSON, dans la
-- table « archive_ancien_site » (page, sections, référencement).
CREATE TABLE IF NOT EXISTS "archive_ancien_site" (
  "id" serial PRIMARY KEY,
  "archive_le" timestamp with time zone DEFAULT now() NOT NULL,
  "contenu" jsonb NOT NULL
);
--> statement-breakpoint
INSERT INTO "archive_ancien_site" ("contenu")
SELECT jsonb_build_object(
  'page', to_jsonb(p),
  'sections', (SELECT coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) FROM "sections" s WHERE s."page_id" = p."id"),
  'seo', (SELECT to_jsonb(m) FROM "seo_meta" m WHERE m."page_id" = p."id")
)
FROM "pages" p
WHERE p."slug" <> 'accueil-moderne'
  AND EXISTS (SELECT 1 FROM "pages" x WHERE x."slug" = 'accueil-moderne');
--> statement-breakpoint
-- Le référencement de l'ancien accueil (titre, description, image de partage)
-- passe au nouveau, s'il n'en a pas.
UPDATE "seo_meta" SET "page_id" = (SELECT "id" FROM "pages" WHERE "slug" = 'accueil-moderne')
WHERE "page_id" IN (SELECT "id" FROM "pages" WHERE "is_home" = true AND "slug" <> 'accueil-moderne')
  AND EXISTS (SELECT 1 FROM "pages" x WHERE x."slug" = 'accueil-moderne')
  AND NOT EXISTS (
    SELECT 1 FROM "seo_meta" m JOIN "pages" x ON x."id" = m."page_id" WHERE x."slug" = 'accueil-moderne'
  );
--> statement-breakpoint
DELETE FROM "pages"
WHERE "slug" <> 'accueil-moderne'
  AND EXISTS (SELECT 1 FROM "pages" x WHERE x."slug" = 'accueil-moderne');
--> statement-breakpoint
UPDATE "pages" SET "is_home" = true WHERE "slug" = 'accueil-moderne';
--> statement-breakpoint
-- Les modèles personnels enregistrés depuis l'ancien site (blocs classiques).
DELETE FROM "saved_sections" WHERE "type" !~ '^m[A-Z]';
--> statement-breakpoint
-- Le menu composé à la main de l'ancien site : le nouveau se fait tout seul.
UPDATE "settings" SET "navigation" = NULL;
