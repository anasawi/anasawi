import { PoliceModerne } from '@/components/anasawi/PoliceModerne'
import { AdminBar } from '@/components/site/AdminBar'
import { parseIdentity } from '@/lib/identity'
import { getSettings } from '@/server/queries'

/**
 * Le site public — sa direction artistique « moderne » : le fond, les
 * couleurs, les polices et les animations réglés dans Réglages ›
 * Apparence (PoliceModerne). La barre du haut et le pied de page sont
 * posés par chaque page (accueil, pages légales).
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()
  const style = parseIdentity(settings.identity).moderne
  return (
    <div className="ad min-h-screen overflow-x-clip bg-[var(--ad-ivoire)] antialiased">
      <PoliceModerne style={style} />
      {children}
      {/* Connectée : la pastille « Aperçu · Modifier », vers l'éditeur. */}
      <AdminBar editHref="/admin/accueil" className="bottom-5 lg:bottom-7" />
    </div>
  )
}
