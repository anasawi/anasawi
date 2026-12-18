'use client'

import { StyleModerneCard } from './StyleModerneCard'
import type { StyleModerne } from '@/lib/style-moderne'

/**
 * L'onglet Apparence : les couleurs, les polices et les animations du
 * site. L'état vit dans `SettingsWorkbench`.
 */
export function ApparenceTab({
  styleModerne,
  onStyleModerne,
  nom,
}: {
  styleModerne: StyleModerne
  onStyleModerne: (next: StyleModerne) => void
  nom: string
}) {
  return <StyleModerneCard style={styleModerne} onChange={onStyleModerne} nom={nom} />
}
