import { getOwner, withOneOwner } from '../owner'
import { createProfileRecord, profilesActions, profilesReducer } from '../redux/profilesSlice'
import { Profile } from '../types'

const profile = (name: string, owner?: boolean): Profile => ({ id: name, name, color: '#123456', tag: '', createdAt: 1, updatedAt: 1, ...(owner === undefined ? {} : { owner }) })
const owners = (profiles: readonly Profile[]) => profiles.filter((p) => p.owner === true).map(({ name }) => name)

describe('getOwner', () => {
  it('is the marked profile, the very one it was given', () => {
    const jay = { ...profile('Jay', true), keyScheme: 'arrows' }
    expect(getOwner([profile('Amy'), jay, profile('Kid', false)])).toBe(jay)
  })

  it('is nobody without a mark, and takes only true as one', () => {
    expect(getOwner([])).toBeNull()
    expect(getOwner([profile('Amy'), { ...profile('Odd'), owner: 'yes' } as unknown as Profile])).toBeNull()
  })

  it('is the one changed last when a roster holds two', () => {
    const jay = profile('Jay', true)
    const kid = { ...profile('Kid', true), updatedAt: 2 }
    expect(getOwner([jay, kid])).toBe(kid)
    expect(getOwner([kid, jay])).toBe(kid)
  })
})

describe('withOneOwner', () => {
  it('leaves the mark on the owner alone, and every other profile as it was', () => {
    const roster = [profile('Jay', true), { ...profile('Kid', true), updatedAt: 2 }, profile('Amy')]
    const next = withOneOwner(roster)
    expect(owners(next)).toEqual(['Kid'])
    expect(next[1]).toBe(roster[1])
    expect(next[2]).toBe(roster[2])
  })
})

describe('the owner mark in the roster', () => {
  it('moves to the profile that is marked, leaving everyone else as they were', () => {
    const roster = [profile('Jay', true), profile('Kid'), profile('Amy')]
    const next = profilesReducer(roster, profilesActions.update({ id: 'Kid', patch: { owner: true } }))
    expect(owners(next)).toEqual(['Kid'])
    expect(next[2]).toBe(roster[2])
  })

  it('moves to a new profile made with it', () => {
    const kid = createProfileRecord({ name: 'Kid', color: '#123456', tag: 'K', owner: true })
    expect(owners(profilesReducer([profile('Jay', true)], profilesActions.add(kid)))).toEqual(['Kid'])
  })

  it('stays put for any other change, a new profile without it, and an id the roster does not have', () => {
    const roster = [profile('Jay', true), profile('Kid')]
    expect(owners(profilesReducer(roster, profilesActions.update({ id: 'Jay', patch: { name: 'Jason' } })))).toEqual(['Jason'])
    expect(owners(profilesReducer(roster, profilesActions.update({ id: 'Kid', patch: { owner: false } })))).toEqual(['Jay'])
    expect(owners(profilesReducer(roster, profilesActions.add(profile('Amy'))))).toEqual(['Jay'])
    expect(owners(profilesReducer(roster, profilesActions.update({ id: 'gone', patch: { owner: true } })))).toEqual(['Jay'])
  })

  it('goes with the profile when it is unmarked or deleted, to nobody', () => {
    const roster = [profile('Jay', true), profile('Kid')]
    expect(getOwner(profilesReducer(roster, profilesActions.update({ id: 'Jay', patch: { owner: false } })))).toBeNull()
    expect(getOwner(profilesReducer(roster, profilesActions.remove('Jay')))).toBeNull()
  })

  it('is only on a new record made with it', () => {
    expect(createProfileRecord({ name: 'Amy', color: '#123456', tag: 'A' })).not.toHaveProperty('owner')
    expect(createProfileRecord({ name: 'Amy', color: '#123456', tag: 'A', owner: false })).not.toHaveProperty('owner')
  })
})
