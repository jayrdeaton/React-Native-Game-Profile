import { Profile } from './types'

export interface ProfileGroups<P extends Profile> {
  favorites: P[]
  others: P[]
}

// Every list of profiles is in this order: the favorites, then everyone else (Jay, 2026-11-30: 20 nieces and nephews on one phone,
// his own family's first), each alphabetical - a list has no other natural order (creation order isn't meaningful to look someone
// up by), and it's the one that stays usable past a handful. With no favorites, or nothing but, it's one alphabetical list.
export function groupProfiles<P extends Profile>(profiles: readonly P[]): ProfileGroups<P> {
  const sorted = [...profiles].sort((a, b) => a.name.localeCompare(b.name))
  return { favorites: sorted.filter((profile) => profile.favorite === true), others: sorted.filter((profile) => profile.favorite !== true) }
}

// Whether a list draws a line between the two.
export function hasFavoritesDivider({ favorites, others }: ProfileGroups<Profile>): boolean {
  return favorites.length > 0 && others.length > 0
}
