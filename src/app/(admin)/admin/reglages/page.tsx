import { SettingsWorkbench } from '@/components/admin/SettingsWorkbench'
import { requireAdmin } from '@/lib/auth'
import { parseIdentity } from '@/lib/identity'
import { phraseDeConfirmation } from '@/server/actions/synchronisation'
import {
  getAllMedia,
  getModernPageForAdmin,
  getSettings,
} from '@/server/queries'
import { listUsers } from '@/server/queries/users'
import { configSynchro } from '@/server/synchronisation'

export const dynamic = 'force-dynamic'

/**
 * Les réglages du site — un écran, des onglets : coordonnées, apparence,
 * menu, pied de page, référencement, utilisateurs, synchronisation. Les anciennes adresses
 * (/navigation, /seo, /parametres, /identite) y redirigent.
 */
export default async function ReglagesPage() {
  const [settings, library, home, user, phrase, comptes] = await Promise.all([
    getSettings(),
    getAllMedia(),
    getModernPageForAdmin(),
    requireAdmin(),
    phraseDeConfirmation(),
    listUsers(),
  ])

  return (
    <SettingsWorkbench
      settings={settings}
      identity={parseIdentity(settings.identity)}
      library={library}
      synchro={{ config: configSynchro(), phrase, proprietaire: user.role === 'owner' }}
      utilisateurs={comptes.ok ? comptes.data : []}
      referencement={
        home
          ? { page: home, seo: home.seo, library, siteName: settings.siteName }
          : null
      }
    />
  )
}
