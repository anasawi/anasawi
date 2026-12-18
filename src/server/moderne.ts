import 'server-only'

import { and, eq, isNull, sql } from 'drizzle-orm'

import { PAGE_MODERNE_PAR_DEFAUT } from '@/blocks/moderne/blocs'
import type { Contenu } from '@/blocks/moderne/contenu'
import { ancreSectionModerne, estVide, TEXTES, textesDe, type CleTextes } from '@/blocks/moderne/textes'
import { blockRegistry, getBlock } from '@/blocks/registry'
import { chargerContenu } from '@/components/anasawi/charger'
import { projectSection } from '@/lib/snapshot'
import { db } from '@/server/db'
import { pages, sections, type Section } from '@/server/db/schema'
import { SLUG_MODERNE } from '@/server/queries'

/**
 * La page du site : créée au premier passage dans l'éditeur, avec ses
 * sections dans l'ordre, et publiée d'emblée (sinon l'accueil resterait
 * vide jusqu'au premier « Publier »).
 *
 * À CHAQUE ouverture de l'éditeur, ensuite :
 *  - les champs vides des sections jamais préremplies reçoivent le texte
 *    réellement affiché (`preremplir`) — on modifie ce qu'on voit ;
 *  - le pied de page, devenu une section modifiable, est ajouté s'il
 *    manque.
 * Rien de ce qui a été saisi n'est jamais écrasé.
 */
export async function assurerPageModerne(): Promise<void> {
  const [existante] = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, SLUG_MODERNE)).limit(1)

  if (!existante) {
    const contenu = await chargerContenu({ brouillon: true })
    const [page] = await db
      .insert(pages)
      .values({ slug: SLUG_MODERNE, title: 'Accueil', status: 'published' })
      .onConflictDoNothing()
      .returning()
    if (!page) return
    /* Elle devient la page d'accueil si aucune autre ne l'est (index
       unique : une seule page d'accueil). */
    await db
      .update(pages)
      .set({ isHome: true })
      .where(and(eq(pages.id, page.id), sql`NOT EXISTS (SELECT 1 FROM ${pages} WHERE ${pages.isHome} = true)`))
    const lignes = await db
      .insert(sections)
      .values(
        PAGE_MODERNE_PAR_DEFAUT.map((type, i) => {
          const bloc = blockRegistry[type]
          return {
            pageId: page.id,
            type,
            sortOrder: i,
            payload: { ...(bloc.schema.parse(bloc.defaults) as Record<string, unknown>), ...(bloc.preremplir?.(contenu) ?? {}) },
          }
        }),
      )
      .returning()
    await db
      .update(pages)
      .set({ publishedSnapshot: lignes.map(projectSection), publishedAt: new Date() })
      .where(eq(pages.id, page.id))
    return
  }

  const lignes = await db
    .select()
    .from(sections)
    .where(and(eq(sections.pageId, existante.id), isNull(sections.parentId)))

  /* RIEN À FAIRE dans l'immense majorité des ouvertures : pied de page
     présent, sections préremplies, aucun champ nouveau. On ne charge alors
     pas le contenu (six lectures) — l'éditeur s'ouvre plus vite. */
  const aFaire =
    !lignes.some((s) => s.type === 'mHorizon') ||
    lignes.some((s) => {
      const bloc = getBlock(s.type)
      if (!bloc?.preremplir) return false
      const payload = (s.payload ?? {}) as Record<string, unknown>
      if (payload.rempli !== true) return true
      const forme = (bloc.schema as unknown as { shape?: Record<string, unknown> }).shape
      /* `masquerMenu` n'a pas de valeur de départ : son absence vaut « non ». */
      return forme ? Object.keys(forme).some((cle) => cle !== 'masquerMenu' && !(cle in payload)) : false
    })
  if (!aFaire) return
  const contenu = await chargerContenu({ brouillon: true })

  /* Le pied de page, s'il manque : en dernier. */
  if (!lignes.some((s) => s.type === 'mHorizon')) {
    const bloc = blockRegistry.mHorizon
    await db.insert(sections).values({
      pageId: existante.id,
      type: 'mHorizon',
      sortOrder: lignes.reduce((m, s) => Math.max(m, s.sortOrder + 1), 0),
      payload: { ...(bloc.schema.parse(bloc.defaults) as Record<string, unknown>), ...bloc.preremplir!(contenu) },
    })
  }

  /* Le préremplissage des sections qui ne l'ont jamais été. */
  for (const s of lignes) {
    const bloc = getBlock(s.type)
    const payload = (s.payload ?? {}) as Record<string, unknown>
    if (!bloc?.preremplir) continue
    const valeurs = bloc.preremplir(contenu)
    if (payload.rempli === true) {
      /* Déjà préremplie : seuls les champs AJOUTÉS depuis (absents de
         l'enregistrement) reçoivent leur texte de départ. */
      const nouveaux = Object.entries(valeurs).filter(([cle]) => !(cle in payload))
      if (nouveaux.length)
        await db
          .update(sections)
          .set({ payload: { ...payload, ...Object.fromEntries(nouveaux) }, updatedAt: new Date() })
          .where(eq(sections.id, s.id))
      continue
    }
    const suite: Record<string, unknown> = { ...payload }
    for (const [cle, valeur] of Object.entries(valeurs)) if (estVide(suite[cle])) suite[cle] = valeur
    suite.rempli = true
    await db.update(sections).set({ payload: suite, updatedAt: new Date() }).where(eq(sections.id, s.id))
  }
}

/** Les valeurs préremplies d'un bloc moderne (création d'une section). */
export async function valeursDeDepart(type: string): Promise<Record<string, unknown> | null> {
  const bloc = getBlock(type)
  if (!bloc?.preremplir) return null
  return bloc.preremplir(await chargerContenu({ brouillon: true }))
}

/** « Rendez-vous », « rendez vous » et « Rendez-Vous » : le même nom. */
const normaliser = (texte: string) =>
  texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase()

/**
 * Le menu du site : les sections affichées, dans l'ordre de la page — sauf
 * l'ouverture (le logo y mène), le pied de page, les décors (séparateurs,
 * bandeau de mots), les sections marquées « Masquer dans le menu », et la
 * section de rendez-vous (le bouton du menu y mène déjà). Le NOM de chaque
 * entrée se modifie (champ « Dans le menu » ; vide, son nom par défaut).
 */
export function menuModerne(lignes: Section[], c: Contenu): { href: string; label: string }[] {
  return lignes
    .filter((s) => s.isActive && !s.parentId && s.type !== 'mSeuil')
    .filter((s) => {
      const bloc = getBlock(s.type)
      /* Ni le pied de page, ni les décors (séparateurs…), ni les sections
         qu'on a retirées du menu. Leur ancre reste : les liens vers elles
         marchent toujours. */
      return !!bloc && !bloc.piedDePage && !bloc.horsMenu && (s.payload as { masquerMenu?: unknown } | null)?.masquerMenu !== true
    })
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => {
      const payload = (s.payload ?? {}) as Record<string, unknown>
      const cle = s.type as CleTextes
      const saisi = (cle in TEXTES ? (textesDe(cle, c, payload) as { menu?: string }).menu : (payload.menu as string | undefined)) ?? ''
      const etiquette = typeof payload.etiquette === 'string' ? payload.etiquette : ''
      const parDefaut = (cle in TEXTES ? (TEXTES[cle](c) as { menu?: string }).menu : '') || etiquette || getBlock(s.type)?.label || 'Section'
      return { href: `#${ancreSectionModerne(s)}`, label: saisi.trim() || parDefaut.replace(/\*/g, '').trim() }
    })
    /* Le bouton du menu (« Rendez-vous ») mène déjà au rendez-vous : pas
       d'entrée en double — ni vers la même ancre, ni sous le même nom
       (cas d'une prise de rendez-vous en ligne : le bouton mène ailleurs,
       mais deux « Rendez-vous » côte à côte se confondent). */
    .filter((l) => {
      const bouton = normaliser(c.pied.boutonMenu || 'Rendez-vous')
      return l.href !== c.rdv && l.href !== `/${c.rdv}` && normaliser(l.label) !== bouton
    })
}

export { TEXTES }
