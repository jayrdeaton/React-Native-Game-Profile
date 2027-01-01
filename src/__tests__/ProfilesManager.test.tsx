import { useAutoPaperTheme } from '@rific/auto-paper'
import { useLettering } from '@rific/dialogs'
import { TouchableRipple } from '@rific/feedback-press'
import { FadingScrollView } from '@rific/scroll-view/fading'
import { act, render } from '@testing-library/react'
import { useWindowDimensions, View } from 'react-native'
import { Icon, Text } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { NEW_PROFILE_ID } from '../EditProfileScreen'
import { ProfileChip } from '../ProfileChip'
import { ProfilesManager, ProfilesManagerProps } from '../ProfilesManager'
import { Profile } from '../types'

// ProfileChip is the list's only child component - mocked down to a jest.fn() the same way this fleet
// mocks any child, so a row's props to it (which profile, what size) can be asserted directly.
jest.mock('../ProfileChip', () => ({
  ProfileChip: jest.fn(() => null)
}))

// EditProfileScreen is imported for NEW_PROFILE_ID only; its own dependencies (hud, the toaster) are
// stubbed so loading it here doesn't need them. Its own suite is EditProfileScreen.test.tsx.
// useLettering returns what a game's LetteringProvider holds: nothing, unless a test hands it a title
// (as OptionPicker.test.tsx does the label).
jest.mock('@rific/dialogs', () => ({
  ConfirmDialog: jest.fn(() => null),
  useLettering: jest.fn(() => ({}))
}))

jest.mock('@rific/toaster', () => ({
  useToast: jest.fn()
}))

jest.mock('@rific/auto-paper', () => ({
  useAutoPaperTheme: jest.fn(),
  getContrastColor: jest.fn(() => '#FFFFFF'),
  defaultColors: []
}))
// A pass-through, like the react-native mock's ScrollView.
jest.mock('@rific/scroll-view/fading', () => ({
  FadingScrollView: jest.fn(({ children }: any) => children ?? null)
}))

jest.mock('@rific/feedback-press', () => {
  const stub = ({ children }: any) => children ?? null
  return {
    Button: jest.fn(stub),
    IconButton: jest.fn(() => null),
    TouchableRipple: jest.fn(stub)
  }
})

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: jest.fn(() => ({ top: 0, bottom: 0, left: 0, right: 0 }))
}))

jest.mock('react-native-paper', () => {
  const stub = ({ children }: any) => children ?? null
  return {
    Icon: jest.fn(() => null),
    Text: jest.fn(stub),
    TextInput: jest.fn(() => null)
  }
})

const mockUseAutoPaperTheme = useAutoPaperTheme as jest.MockedFunction<typeof useAutoPaperTheme>
const mockTouchableRipple = TouchableRipple as jest.MockedFunction<typeof TouchableRipple>
const mockText = Text as jest.MockedFunction<typeof Text>
const mockProfileChip = ProfileChip as jest.MockedFunction<typeof ProfileChip>

function createProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'profile-id',
    name: 'Profile',
    color: '#123456',
    tag: '',
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides
  }
}

function flattenText(node: any): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(flattenText).join('')
  if (typeof node === 'object' && 'props' in node) return flattenText(node.props?.children)
  return ''
}

function findTouchableRippleByText(text: string): any {
  const calls = mockTouchableRipple.mock.calls
  for (let i = calls.length - 1; i >= 0; i--) {
    const props = calls[i][0] as any
    if (flattenText(props.children).includes(text)) return props
  }
  throw new Error(`No TouchableRipple renders text "${text}"`)
}

function hasTextContaining(...fragments: string[]): boolean {
  return mockText.mock.calls.some(([props]) => {
    const text = flattenText((props as any).children)
    return fragments.every((fragment) => text.includes(fragment))
  })
}

function renderManager(overrides: Partial<ProfilesManagerProps> = {}) {
  const onEdit = jest.fn()
  const utils = render(<ProfilesManager profiles={[]} onEdit={onEdit} {...overrides} />)
  return { ...utils, onEdit }
}

beforeEach(() => {
  jest.clearAllMocks()
  mockUseAutoPaperTheme.mockReturnValue({ dark: false } as any)
})

describe('ProfilesManager', () => {
  it('renders the "Profiles" header title and an optional headerLeft slot', () => {
    renderManager({ headerLeft: <Text>BACK</Text> })
    expect(hasTextContaining('Profiles')).toBe(true)
    expect(hasTextContaining('BACK')).toBe(true)
  })

  it('renders every profile as a sorted roster row, plus a trailing New Profile row', () => {
    const charlie = createProfile({ id: 'c', name: 'Charlie' })
    const alice = createProfile({ id: 'a', name: 'Alice' })
    const bob = createProfile({ id: 'b', name: 'Bob' })
    renderManager({ profiles: [charlie, alice, bob] })

    expect(mockProfileChip.mock.calls.map(([props]) => (props as any).profile.name)).toEqual(['Alice', 'Bob', 'Charlie'])
    expect((mockProfileChip.mock.calls[0][0] as any).size).toBe(40)
    expect(mockTouchableRipple.mock.calls.map(([props]) => flattenText((props as any).children))).toEqual(['Alice', 'Bob', 'Charlie', 'New Profile'])
  })

  // Jay, 2026-11-30: 20 nieces and nephews on one phone, his own family's at the top.
  describe('favorites', () => {
    const jay = createProfile({ id: 'j', name: 'Jay', favorite: true })
    const kid = createProfile({ id: 'k', name: 'Kid', favorite: true })
    const amy = createProfile({ id: 'a', name: 'Amy' })
    const nora = createProfile({ id: 'n', name: 'Nora', favorite: false })
    const flat = (style: any): Record<string, any> => (Array.isArray(style) ? style.reduce((merged: Record<string, any>, part: any) => ({ ...merged, ...flat(part) }), {}) : style || {})
    const rowNames = () => mockProfileChip.mock.calls.map(([props]) => (props as any).profile.name)
    const dividers = () => (View as unknown as jest.Mock).mock.calls.map(([props]) => flat(props.style)).filter((style) => style.height === 1)
    const stars = () => (Icon as unknown as jest.Mock).mock.calls.map(([props]) => props).filter((props) => String(props.source).startsWith('star'))

    it('come first, everyone else under a hairline in the text color, New Profile last', () => {
      renderManager({ profiles: [nora, kid, amy, jay] })

      expect(rowNames()).toEqual(['Jay', 'Kid', 'Amy', 'Nora'])
      expect(dividers()).toEqual([expect.objectContaining({ backgroundColor: '#000000', opacity: 0.2 })])
      expect(flattenText((mockTouchableRipple.mock.calls.at(-1)![0] as any).children)).toBe('New Profile')
    })

    it('draw no line with none of them, or nothing else', () => {
      const { unmount } = renderManager({ profiles: [amy, nora] })
      unmount()
      renderManager({ profiles: [jay, kid] })
      expect(dividers()).toEqual([])
    })

    it("end in a star, a mark on the row that opens the profile's screen, and nobody else has one", () => {
      const { onEdit } = renderManager({ profiles: [amy, jay] })
      expect(stars()).toEqual([{ source: 'star', size: 20, color: '#000000' }])
      expect(flattenText(findTouchableRippleByText('Jay').children)).toBe('Jay')
      expect(findTouchableRippleByText('Jay').accessibilityLabel).toBe('Jay, favorite')
      expect(findTouchableRippleByText('Amy').accessibilityLabel).toBe('Amy')

      act(() => findTouchableRippleByText('Jay').onPress())
      expect(onEdit).toHaveBeenLastCalledWith('j')
    })
  })

  it("marks the device's owner with a crown, before a favorite's star, and nobody else", () => {
    const icons = () => (Icon as unknown as jest.Mock).mock.calls.map(([props]) => props.source).filter((source) => source !== 'plus')
    renderManager({ profiles: [createProfile({ id: 'j', name: 'Jay', favorite: true, owner: true }), createProfile({ id: 'k', name: 'Kid', owner: true }), createProfile({ id: 'a', name: 'Amy' })] })

    expect(icons()).toEqual(['crown', 'star'])
    expect(findTouchableRippleByText('Jay').accessibilityLabel).toBe('Jay, owner, favorite')
    expect(findTouchableRippleByText('Kid').accessibilityLabel).toBe('Kid')
  })

  // The Settings sheet's and the Achievements screen's edge fade, so every scrolling screen in the fleet reads the same.
  it('scrolls its rows in a FadingScrollView with no indicator', () => {
    renderManager({ profiles: [createProfile({ id: 'a', name: 'Alice' })] })
    expect((FadingScrollView as unknown as jest.Mock).mock.lastCall![0].showsVerticalScrollIndicator).toBe(false)
  })

  // The Edit Profile screen is the game's own route (Jay, 2026-11-20): the list only asks for it.
  it("opens a profile's Edit Profile screen through onEdit with its id, and New Profile with NEW_PROFILE_ID", () => {
    const alice = createProfile({ id: 'a', name: 'Alice' })
    const { onEdit } = renderManager({ profiles: [alice] })

    act(() => findTouchableRippleByText('Alice').onPress())
    expect(onEdit).toHaveBeenLastCalledWith('a')

    act(() => findTouchableRippleByText('New Profile').onPress())
    expect(onEdit).toHaveBeenLastCalledWith(NEW_PROFILE_ID)
    expect(onEdit).toHaveBeenCalledTimes(2)
  })

  it('draws its text in fg, black on light and white on dark by default', () => {
    renderManager()
    const title = () =>
      mockText.mock.calls
        .map(([props]) => props as any)
        .filter((props) => flattenText(props.children) === 'Profiles')
        .pop()
    expect(title().style).toEqual(expect.arrayContaining([{ color: '#000000' }]))

    mockUseAutoPaperTheme.mockReturnValue({ dark: true } as any)
    renderManager()
    expect(title().style).toEqual(expect.arrayContaining([{ color: '#FFFFFF' }]))

    renderManager({ fg: '#123123' })
    expect(title().style).toEqual(expect.arrayContaining([{ color: '#123123' }]))
  })

  // A game's own title lettering (hud's LetteringProvider: DuelTastic's Orbitron, AlphaTastic's sketch
  // font), laid over the title's own type, as @rific/dialogs' Page and the shell's loadout header.
  describe("the title's lettering", () => {
    const titleProps = () =>
      mockText.mock.calls
        .map(([props]) => props as any)
        .filter((props) => flattenText(props.children) === 'Profiles')
        .pop()

    afterEach(() => {
      jest.mocked(useLettering).mockReturnValue({})
    })

    it('is the plain titleVariant type without a game lettering', () => {
      renderManager()
      expect(titleProps().variant).toBe('headlineSmall')
      expect([titleProps().style].flat(Infinity).filter(Boolean)).toEqual([{ flexShrink: 1, fontWeight: 'bold' }, { color: '#000000' }])
    })

    it("carries the game's title lettering over its own type, after its color", () => {
      const lettering = { fontFamily: 'Orbitron_700Bold', fontWeight: 'normal' as const }
      jest.mocked(useLettering).mockReturnValue({ title: lettering })
      renderManager({ titleVariant: 'titleLarge' })

      const props = titleProps()
      expect(props.variant).toBe('titleLarge')
      const style = [props.style].flat(Infinity)
      expect(style).toContainEqual(lettering)
      expect(style.indexOf(lettering)).toBeGreaterThan(style.findIndex((entry: any) => entry?.color === '#000000'))
    })

    it('letters only the title, not the rows', () => {
      jest.mocked(useLettering).mockReturnValue({ title: { fontFamily: 'Orbitron_700Bold' } })
      renderManager({ profiles: [createProfile({ name: 'Alice' })] })

      const lettered = mockText.mock.calls.map(([props]) => props as any).filter((props) => [props.style].flat(Infinity).some((entry: any) => entry?.fontFamily === 'Orbitron_700Bold'))
      expect(lettered.map((props) => flattenText(props.children))).toEqual(['Profiles'])
    })
  })

  // @rific/dialogs' Page in a wide window (widePage.ts): no header band.
  describe('in a landscape window', () => {
    const flat = (style: any): Record<string, any> => (Array.isArray(style) ? style.reduce((merged: Record<string, any>, part: any) => ({ ...merged, ...flat(part) }), {}) : style || {})
    const turn = (width: number, height: number, insets = { top: 0, bottom: 0, left: 0, right: 0 }) => {
      jest.mocked(useWindowDimensions).mockReturnValue({ width, height, scale: 3, fontScale: 1 })
      jest.mocked(useSafeAreaInsets).mockReturnValue(insets)
    }
    const scroller = () => {
      const props = (FadingScrollView as unknown as jest.Mock).mock.lastCall![0]
      return { box: flat(props.style), content: flat(props.contentContainerStyle), first: [props.children].flat()[0] }
    }
    // The View headerLeft is drawn in.
    const header = () => (View as unknown as jest.Mock).mock.calls.map(([props]) => props).filter((props) => [props.children].flat().some((child: any) => flattenText(child) === 'BACK'))
    const BACK = <Text>BACK</Text>

    afterEach(() => turn(402, 874))

    it("stands headerLeft in the window's corner, and draws the title as the roster's first line", () => {
      turn(874, 402)
      renderManager({ headerLeft: BACK })

      expect(flat(header().at(-1).style)).toMatchObject({ position: 'absolute', top: 0, left: 0, zIndex: 1 })
      expect(header().at(-1).pointerEvents).toBe('box-none')
      expect([header().at(-1).children].flat().map(flattenText).join('')).toBe('BACK')
      expect(flattenText(scroller().first)).toBe('Profiles')
      expect(scroller().content.paddingTop).toBe(14)
    })

    it('keeps the header band upright, its title beside headerLeft', () => {
      renderManager({ headerLeft: BACK })

      expect(flat(header().at(-1).style).position).toBeUndefined()
      expect([header().at(-1).children].flat().map(flattenText).join('')).toBe('BACKProfiles')
      expect(flattenText(scroller().first)).not.toContain('Profiles')
      expect(scroller().content).toMatchObject({ paddingHorizontal: 20 })
      expect(scroller().content.paddingTop).toBeUndefined()
    })

    it("keeps the roster clear of the corner and each side's inset, the same on both sides", () => {
      turn(874, 402, { top: 0, bottom: 21, left: 62, right: 34 })
      renderManager({ headerLeft: BACK })
      expect(scroller().content.paddingHorizontal).toBe(60 + 62)

      // With nothing in the corner, the content's own padding.
      renderManager()
      expect(scroller().content.paddingHorizontal).toBe(20 + 62)
    })

    it('caps the roster at maxContentWidth, centered, with the same page on an iPad held either way', () => {
      turn(1180, 820)
      renderManager({ headerLeft: BACK, maxContentWidth: 640 })
      expect(scroller().content.paddingHorizontal).toBe((1180 - 640) / 2 + 20)

      // Too narrow for the cap to matter: the corner's gutter.
      turn(667, 375)
      renderManager({ headerLeft: BACK, maxContentWidth: 640 })
      expect(scroller().content.paddingHorizontal).toBe(60)

      // Jay, 2027-01-01: an upright iPad's ran its full width. The 13-inch, then the mini.
      for (const [width, height] of [
        [1032, 1376],
        [744, 1133]
      ]) {
        turn(width, height)
        renderManager({ headerLeft: BACK, maxContentWidth: 640 })
        expect(scroller().content).toMatchObject({ paddingHorizontal: (width - 640) / 2 + 20, paddingTop: 14 })
        expect(flat(header().at(-1).style)).toMatchObject({ position: 'absolute', left: 0 })
        expect(flattenText(scroller().first)).toBe('Profiles')
      }
    })

    // HexFleet's pages are a 720 column (2027-01-01).
    it("goes by the room it's given in a column narrower than the window, and by the window again once it fills it", () => {
      const lay = (width: number, height: number) =>
        act(() =>
          (View as unknown as jest.Mock).mock.calls
            .filter(([props]) => props.onLayout)
            .at(-1)![0]
            .onLayout({ nativeEvent: { layout: { width, height } } })
        )
      turn(1440, 900)
      renderManager({ headerLeft: BACK, maxContentWidth: 640 })
      expect(scroller().content.paddingHorizontal).toBe(420)

      lay(720, 900)
      expect(scroller().content.paddingHorizontal).toBe(60)

      // Hidden: no size to go by, so the last one stands.
      lay(0, 0)
      expect(scroller().content.paddingHorizontal).toBe(60)

      lay(1440, 900)
      expect(scroller().content.paddingHorizontal).toBe(420)
    })

    it('upright with no room beside the cap, keeps the header band and still caps the roster', () => {
      turn(700, 1000)
      renderManager({ headerLeft: BACK, maxContentWidth: 640 })
      expect(flat(header().at(-1).style).position).toBeUndefined()
      expect(scroller().content.paddingHorizontal).toBe(50)

      // And with no cap, an iPad's full width.
      turn(1032, 1376)
      renderManager({ headerLeft: BACK })
      expect(flat(header().at(-1).style).position).toBeUndefined()
      expect(scroller().content.paddingHorizontal).toBe(20)
    })

    it('starts under the status bar where there is one, so nothing scrolls beneath it', () => {
      turn(1180, 820, { top: 24, bottom: 20, left: 0, right: 0 })
      renderManager({ headerLeft: BACK })
      expect(scroller().box.marginTop).toBe(24)
      expect(flat(header().at(-1).style).paddingTop).toBe(8 + 24)
    })
  })
})
