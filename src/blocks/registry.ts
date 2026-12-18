import {
  mArchesBlock,
  mCheminBlock,
  mConversationBlock,
  mEnPratiqueBlock,
  mHorizonBlock,
  mPhraseBlock,
  mPromenadeBlock,
  mRencontreBlock,
  mRendezVousBlock,
  mRespirationBlock,
  mSeuilBlock,
} from './moderne/blocs'
import { MODELES_BLOCS, MODELES_CATEGORIES } from './moderne/modeles'
import type { AnyBlockDefinition } from './types'

/**
 * Registre des blocs : les sections du site (moderne/blocs.tsx) et les
 * modèles de la bibliothèque (moderne/modeles.tsx). Ajouter un type de
 * section reste une seule ligne ici.
 */
export const blockRegistry = {
  mSeuil: mSeuilBlock,
  mRespiration: mRespirationBlock,
  mRencontre: mRencontreBlock,
  mChemin: mCheminBlock,
  mArches: mArchesBlock,
  mEnPratique: mEnPratiqueBlock,
  mPhrase: mPhraseBlock,
  mPromenade: mPromenadeBlock,
  mConversation: mConversationBlock,
  mRendezVous: mRendezVousBlock,
  mHorizon: mHorizonBlock,
  /* Les modèles de la bibliothèque (voir moderne/modeles.tsx). */
  ...MODELES_BLOCS,
} as const satisfies Record<string, AnyBlockDefinition>

export type BlockType = keyof typeof blockRegistry

export const blockTypes = Object.keys(blockRegistry) as BlockType[]

export function isBlockType(value: string): value is BlockType {
  return value in blockRegistry
}

export function getBlock(type: string): AnyBlockDefinition | null {
  return isBlockType(type) ? blockRegistry[type] : null
}

export type BlockOption = {
  type: BlockType
  label: string
  description: string
  group: AnyBlockDefinition['group']
  suggestedAnchor: string
  navigable: boolean
  container: boolean
  inline: boolean
}

/** Fiche de chaque bloc — base de la bibliothèque de templates. */
export const blockOptions: BlockOption[] = blockTypes.map((type) => {
  const block = blockRegistry[type]
  return {
    type,
    label: block.label,
    description: block.description,
    group: block.group,
    suggestedAnchor: block.suggestedAnchor ?? '',
    navigable: block.navigable ?? false,
    container: block.container ?? false,
    inline: block.inline ?? false,
  }
})

/* ════════════════════════════════════════════════════════════════════
   Bibliothèque de templates de sections.

   Le CMS repose sur des sections toutes conçues : l'admin choisit un
   template dans cette bibliothèque, puis remplit ses informations — la
   mise en page, le responsive et les animations sont l'affaire du
   composant. Ajouter un template = un composant + une entrée ici.
   ════════════════════════════════════════════════════════════════════ */

/**
 * Les catégories suivent l'INTENTION de l'utilisatrice (« que voulez-vous
 * ajouter ? »), pas la taxonomie technique des templates :
 * se présenter, présenter son offre, inspirer confiance, enrichir le
 * contenu, être contactée.
 */
/**
 * Les catégories de la bibliothèque — celles d'une personne qui cherche
 * « une section pour… », dans l'ordre où l'on lit un site : s'ouvrir, se
 * présenter, dire sa méthode, montrer ses accompagnements, rassurer,
 * répondre aux questions, montrer le lieu, écrire, et être contactée.
 */
export const TEMPLATE_CATEGORIES = [
  'Ouverture',
  'Qui je suis',
  'Ma méthode',
  'Accompagnements',
  'Questions',
  'Photos & vidéos',
  'Textes',
  'Contact & rendez-vous',
] as const

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]

/** Ce que chaque catégorie sert à faire — affiché dans la bibliothèque. */
export const CATEGORY_HINT: Record<TemplateCategory, string> = {
  'Ouverture': 'La première chose que voient vos visiteurs.',
  'Qui je suis': 'Vous présenter : parcours, valeurs, chiffres, engagements.',
  'Ma méthode': 'Expliquer comment vous travaillez et comment se passe une séance.',
  'Accompagnements': 'Montrer ce que vous proposez, et vos tarifs.',
  'Questions': 'Les questions que l’on vous pose souvent.',
  'Photos & vidéos': 'Le cabinet, le lieu, une ambiance.',
  'Textes': 'Un texte, une phrase forte, une respiration entre deux sections.',
  'Contact & rendez-vous': 'Vos coordonnées et l’invitation à prendre rendez-vous.',
}

/** Catégorie de chaque modèle. Un type absent d'ici (primitives du rendu
    interne : titre, image, colonnes…) n'apparaît pas dans la bibliothèque. */
const CATEGORY_OF: Partial<Record<BlockType, TemplateCategory>> = {
  mSeuil: 'Ouverture',
  mRencontre: 'Qui je suis',
  mChemin: 'Ma méthode',
  mArches: 'Accompagnements',
  mConversation: 'Questions',
  mPromenade: 'Photos & vidéos',
  mRespiration: 'Textes',
  mPhrase: 'Textes',
  mEnPratique: 'Contact & rendez-vous',
  mRendezVous: 'Contact & rendez-vous',
  mHorizon: 'Contact & rendez-vous',
  ...MODELES_CATEGORIES,
}

export type TemplateOption = BlockOption & { category: TemplateCategory }

/** Bibliothèque groupée par catégorie, dans l'ordre de lecture d'un site. */
export const templateLibrary = TEMPLATE_CATEGORIES.map((category) => ({
  category,
  options: blockOptions
    .filter((option) => CATEGORY_OF[option.type] === category)
    .map((option): TemplateOption => ({ ...option, category })),
})).filter((group) => group.options.length > 0)
