import './load-env'

import { db } from './index'
import { faqItems, services, settings } from './schema'

/**
 * Amorce la base avec la structure du site et les coordonnées réelles.
 *
 * Les textes éditoriaux sont provisoires et destinés à être réécrits depuis
 * le CMS. Les coordonnées, elles, sont exactes : ce sont elles qui alimentent
 * le JSON-LD, et une donnée inventée y serait une faute.
 *
 *   npm run db:seed
 */

async function main() {
  console.log('→ Réglages du site')

  await db
    .insert(settings)
    .values({
      id: 'singleton',
      siteName: 'ANASAWI',
      practitionerName: 'Anne Winzenried',
      practitionerTitle: 'Thérapeute',
      tagline:
        'Un espace d’écoute et d’accompagnement thérapeutique à Cesson-Sévigné.',
      contactEmail: 'annewinzenried@orange.fr',
      contactPhone: '06 70 89 44 97',
      addressStreet: '6 rue Saint-Martin',
      addressPostalCode: '35510',
      addressCity: 'Cesson-Sévigné',
      addressCountry: 'FR',
      defaultSeoTitle:
        'Anne Winzenried — Thérapeute à Cesson-Sévigné | ANASAWI',
      defaultSeoDescription:
        'Anne Winzenried, thérapeute à Cesson-Sévigné (35510). Accompagnement thérapeutique doux et personnalisé : écoute, soutien et travail sur soi.',
      /* Horaires et informations pratiques laissés vides volontairement :
         ils seront renseignés depuis le CMS, et sont omis du JSON-LD
         tant qu'ils ne sont pas connus. */
      openingHours: [],
      socialLinks: [],
    })
    .onConflictDoNothing()

  /* La page du site se crée d'elle-même à la première ouverture de
     l'éditeur (voir `assurerPageModerne`), déjà remplie. */

  console.log('→ Accompagnements (provisoires)')

  await db.insert(services).values([
    {
      title: 'Accompagnement individuel',
      slug: 'accompagnement-individuel',
      excerpt:
        'À COMPLÉTER — description courte, visible sur la page d’accueil.',
      body: '',
      duration: '',
      sortOrder: 0,
    },
    {
      title: 'Traversée d’une épreuve',
      slug: 'traversee-epreuve',
      excerpt: 'À COMPLÉTER — description courte.',
      body: '',
      duration: '',
      sortOrder: 1,
    },
    {
      title: 'Travail sur soi',
      slug: 'travail-sur-soi',
      excerpt: 'À COMPLÉTER — description courte.',
      body: '',
      duration: '',
      sortOrder: 2,
    },
  ])

  console.log('→ FAQ (provisoire)')

  await db.insert(faqItems).values([
    {
      question: 'Comment se déroule une première séance ?',
      answer: 'À COMPLÉTER — réponse d’Anne.',
      sortOrder: 0,
    },
    {
      question: 'Combien de temps dure un accompagnement ?',
      answer: 'À COMPLÉTER — réponse d’Anne.',
      sortOrder: 1,
    },
    {
      question: 'Les séances sont-elles remboursées ?',
      answer: 'À COMPLÉTER — réponse d’Anne.',
      sortOrder: 2,
    },
  ])

  console.log('\n✓ Base amorcée.')
  console.log('  Les textes marqués « À COMPLÉTER » sont à réécrire dans /admin.')
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
