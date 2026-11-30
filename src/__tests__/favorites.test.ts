import { groupProfiles, hasFavoritesDivider } from '../favorites'
import { createProfileRecord, profilesActions, profilesReducer } from '../redux/profilesSlice'
import { Profile } from '../types'

const profile = (name: string, favorite?: boolean): Profile => ({ id: name, name, color: '#123456', tag: '', createdAt: 1, updatedAt: 1, ...(favorite === undefined ? {} : { favorite }) })
const names = (profiles: readonly Profile[]) => profiles.map(({ name }) => name)

describe('groupProfiles', () => {
  it('puts the favorites apart from everyone else, each alphabetical, leaving the list it was given alone', () => {
    const roster = [profile('Nora'), profile('Kid', true), profile('Amy'), profile('Jay', true), profile('Ben', false)]
    const before = names(roster)
    const { favorites, others } = groupProfiles(roster)

    expect(names(favorites)).toEqual(['Jay', 'Kid'])
    expect(names(others)).toEqual(['Amy', 'Ben', 'Nora'])
    expect(names(roster)).toEqual(before)
  })

  it('hands back the very profiles it was given, so a game keeps its own fields', () => {
    const jay = { ...profile('Jay', true), keyScheme: 'arrows' }
    expect(groupProfiles([jay]).favorites[0]).toBe(jay)
  })

  it('takes only true as a favorite, whatever a stored roster holds', () => {
    const odd = { ...profile('Odd'), favorite: 'yes' } as unknown as Profile
    expect(groupProfiles([odd]).favorites).toEqual([])
  })

  it('draws a line only between two groups', () => {
    expect(hasFavoritesDivider(groupProfiles([profile('Jay', true), profile('Amy')]))).toBe(true)
    expect(hasFavoritesDivider(groupProfiles([profile('Jay', true)]))).toBe(false)
    expect(hasFavoritesDivider(groupProfiles([profile('Amy')]))).toBe(false)
    expect(hasFavoritesDivider(groupProfiles([]))).toBe(false)
  })
})

describe("a profile's favorite mark", () => {
  it('is on a new profile made as one, and on no other', () => {
    expect(createProfileRecord({ name: 'Kid', color: '#123456', tag: 'K', favorite: true }).favorite).toBe(true)
    expect(createProfileRecord({ name: 'Amy', color: '#123456', tag: 'A', favorite: false })).not.toHaveProperty('favorite')
    expect(createProfileRecord({ name: 'Amy', color: '#123456', tag: 'A' })).not.toHaveProperty('favorite')
  })

  it('is set and cleared by an update, and kept by one that names other fields', () => {
    const starred = profilesReducer([profile('Jay')], profilesActions.update({ id: 'Jay', patch: { favorite: true } }))
    expect(starred[0].favorite).toBe(true)
    // A host's own update.
    const renamed = profilesReducer(starred, profilesActions.update({ id: 'Jay', patch: { name: 'Jason', color: '#654321', tag: 'J' } }))
    expect(renamed[0]).toMatchObject({ name: 'Jason', favorite: true })
    expect(profilesReducer(renamed, profilesActions.update({ id: 'Jay', patch: { favorite: false } }))[0].favorite).toBe(false)
  })
})
