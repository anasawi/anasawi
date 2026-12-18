import type { Metadata } from 'next'

import { sectionsModernesParDefaut } from '@/blocks/moderne/defaut'
import { getBlock } from '@/blocks/registry'
import { chargerContenu } from '@/components/anasawi/charger'
import { Horizon } from '@/components/anasawi/sections'
import { Fil } from '@/components/anasawi/vivant'
import { JsonLd } from '@/components/site/JsonLd'
import { SectionsView } from '@/components/site/SectionsView'
import {
  buildFaqJsonLd,
  buildGraph,
  buildMetadata,
  buildOrganizationJsonLd,
  buildPersonJsonLd,
  buildWebPageJsonLd,
  buildWebSiteJsonLd,
} from '@/lib/seo'
import { absoluteUrl } from '@/lib/utils'
import { menuModerne } from '@/server/moderne'
import { getActiveFaq, getActiveServices, getAllMedia, getMediaByIds, getPublishedHome, getSettings } from '@/server/queries'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPublishedHome(), getSettings()])
  if (!page) {
    const nom = settings.practitionerName ? `${settings.practitionerName} — ` : ''
    return { title: settings.defaultSeoTitle || `${nom}${settings.siteName}` }
  }
  const ogId = page.seo?.ogMediaId ?? settings.defaultOgMediaId
  const [ogImage] = ogId ? await getMediaByIds([ogId]) : []
  return buildMetadata({ page, settings, ogImage: ogImage ?? null, path: '/' })
}

/**
 * L'accueil : les sections publiées de la page d'accueil (composées dans
 * l'éditeur), la barre du haut (menu automatique : une entrée par
 * section) et le pied de page — avec le contenu partagé (réglages,
 * accompagnements, questions, médias).
 */
export default async function AccueilPage() {
  const [page, c, settings, services, faqItems, media] = await Promise.all([
    getPublishedHome(),
    chargerContenu(),
    getSettings(),
    getActiveServices(),
    getActiveFaq(),
    getAllMedia(),
  ])
  const sections = (page?.sections ?? sectionsModernesParDefaut()).filter((s) => s.isActive)
  const liens = menuModerne(sections, c)
  const partage = { ...c, menu: liens }
  /* Le pied de page est une section (modifiable) ; à défaut, celui-ci. */
  const piedEnSection = sections.some((s) => getBlock(s.type)?.piedDePage)

  /* Un seul graphe Schema.org pour toute la page : Person, LocalBusiness,
     WebSite, WebPage et FAQPage liés entre eux par leurs @id. */
  const graph = page
    ? buildGraph([
        buildOrganizationJsonLd(settings, absoluteUrl('/apple-icon'), services),
        buildPersonJsonLd(settings, undefined, services),
        buildWebSiteJsonLd(settings),
        buildWebPageJsonLd(page, '/'),
        buildFaqJsonLd(faqItems),
      ])
    : null

  return (
    <>
      {graph && <JsonLd json={graph} />}
      <Fil liens={liens} rdv={c.rdv} logo={c.logo} marque={c.marque} bouton={c.pied.boutonMenu} boutonTelephone={c.pied.boutonMenuTelephone} />
      <main id="contenu">
        <SectionsView sections={sections} data={{ services, faqItems, settings, media, partage }} />
      </main>
      {!piedEnSection && <Horizon c={c} liens={liens} />}
    </>
  )
}
