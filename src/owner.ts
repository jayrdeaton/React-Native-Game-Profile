import { Profile } from './types'

// The profile that is the device's owner, or null while nobody is marked. Read the owner through this and not `owner` itself: when a
// roster holds more than one mark, the profile changed last has it (every host stamps updatedAt as it marks one).
export function getOwner<P extends Profile>(profiles: readonly P[]): P | null {
  return profiles.reduce<P | null>((owner, profile) => (profile.owner === true && (owner === null || profile.updatedAt > owner.updatedAt) ? profile : owner), null)
}

// The roster with only its owner marked. For saveSharedProfiles: hosts build the roster they save themselves (a map over their
// profiles with the patch), which marks the new owner and leaves the old one marked, where profilesReducer moves the mark.
export function withOneOwner<P extends Profile>(profiles: readonly P[]): P[] {
  const owner = getOwner(profiles)
  return profiles.map((profile) => (profile.owner === true && profile !== owner ? { ...profile, owner: false } : profile))
}
