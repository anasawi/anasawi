import { cache } from 'react'

import { construireContenu, type Contenu } from '@/blocks/moderne/contenu'
import {
  getActiveFaq,
  getActiveServices,
  getAllMedia,
  getMediaFolders,
  getSettings,
} from '@/server/queries'

export type { Contenu, Etape } from '@/blocks/moderne/contenu'

/**
 * Le contenu partagé, chargé depuis la base : réglages, accompagnements,
 * questions, médias. (`brouillon` est gardé pour les appels existants :
 * il ne change plus rien depuis la suppression de l'ancien site, dont
 * les textes servaient de point de départ.)
 */
export function chargerContenu({ brouillon = false }: { brouillon?: boolean } = {}): Promise<Contenu> {
  void brouillon
  return charger()
}

/* Mis en cache le temps d'une requête (`cache` de React, clé : le booléen) :
   l'éditeur le demande deux fois (préremplissage, puis la page), une seule
   lecture. */
const charger = cache(async (): Promise<Contenu> => {
  const [settings, services, faq, media, dossiers] = await Promise.all([
    getSettings(),
    getActiveServices(),
    getActiveFaq(),
    getAllMedia(),
    getMediaFolders(),
  ])
  return construireContenu({
    settings,
    services,
    faq,
    media,
    dossiers,
    sections: [],
    categorieDe: () => undefined,
  })
})
