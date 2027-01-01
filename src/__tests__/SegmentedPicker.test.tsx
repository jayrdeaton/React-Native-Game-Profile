import { TouchableRipple } from '@rific/feedback-press'
import type { PopoverHost } from '@tastic/hud/chrome'
import { useAutoAlign } from '@tastic/hud/chrome'
import { act, render } from '@testing-library/react'
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { Icon, Text } from 'react-native-paper'

import { RELAYOUT_SETTLE_MS } from '../PickerMenu'
import { getSegmentedPickerContentSize, type PickerSection, type PickerSegments, SegmentedPicker } from '../SegmentedPicker'

// The same stand-ins as OptionPicker.test.tsx.
jest.mock('@rific/auto-paper', () => ({
  getContrastColor: jest.fn((color: string) => `contrast(${color})`),
  defaultColors: Array.from({ length: 20 }, (_, i) => ({ label: `Color ${i}`, value: `#0000${i.toString(16).padStart(2, '0')}` }))
}))
// A pass-through, like the react-native mock's ScrollView.
jest.mock('@rific/scroll-view/fading', () => ({
  FadingScrollView: jest.fn((props: { children?: unknown }) => props.children ?? null)
}))
jest.mock('@rific/feedback-press', () => ({ TouchableRipple: jest.fn((props: { children?: unknown }) => props.children ?? null) }))
jest.mock('@rific/dialogs', () => ({ useLettering: jest.fn(() => ({})) }))
jest.mock('@tastic/hud/chrome', () => ({
  ...jest.requireActual('../__mocks__/hudMenu'),
  MONO_FONT: 'monospace',
  PopoverBody: jest.fn((props: { visible?: boolean; children?: unknown }) => (props.visible ? (props.children ?? null) : null)),
  useAutoAlign: jest.fn(() => ({ align: 'center', maxHeight: 400, measured: true, triggerRef: { current: null }, verticalAlign: 'below' }))
}))
jest.mock('../IdentityChip', () => ({ IdentityChip: jest.fn(() => null) }))
jest.mock('../ProfileChip', () => ({ ProfileChip: jest.fn(() => null) }))

type Pressable = { children?: unknown; disabled?: boolean; onPress?: () => void; accessibilityLabel?: string; accessibilityRole?: string; 'aria-checked'?: boolean; 'aria-expanded'?: boolean; accessibilityState?: { selected?: boolean }; style?: StyleProp<ViewStyle> }
const mockRipple = TouchableRipple as unknown as jest.Mock
const mockText = Text as unknown as jest.Mock
const ID = 'shell-cpus'
const makeHost = (openId: string | null) => ({ openId, toggle: jest.fn(), close: jest.fn() }) as PopoverHost & { toggle: jest.Mock; close: jest.Mock }

const SEGMENTS = (over: Partial<PickerSegments> = {}): PickerSegments => ({
  heading: 'CPUs',
  options: [
    { value: '0', label: 'None' },
    { value: '1', label: '1', accessibilityLabel: '1 CPU' },
    { value: '2', label: '2', accessibilityLabel: '2 CPUs' }
  ],
  value: '1',
  onChange: jest.fn(),
  ...over
})
const SECTION = (over: Partial<PickerSection> = {}): PickerSection => ({
  heading: 'Level',
  options: [
    { value: 'easy', label: 'Easy', detail: 'Garter' },
    { value: 'normal', label: 'Medium', detail: 'Rattler' },
    { value: 'hard', label: 'Hard', detail: 'King Cobra' }
  ],
  value: 'easy',
  onChange: jest.fn(),
  ...over
})

function show({ host = makeHost(ID), segments = [SEGMENTS()], section = SECTION() }: { host?: PopoverHost; segments?: PickerSegments[]; section?: PickerSection } = {}) {
  return render(<SegmentedPicker id={ID} host={host} segments={segments} section={section} label='1 · Easy' caption='CPUs' sizingLabels={[{ label: 'None' }, { label: '2 · Medium' }]} color='#123456' dark icon='robot' />)
}

const texts = () => mockText.mock.calls.map((call) => (call[0] as { children?: unknown }).children)
const pressable = (label: string) => mockRipple.mock.calls.map((call) => call[0] as Pressable).findLast((props) => props.accessibilityLabel === label)
// A row's ripple: the last radio whose children draw `label`.
const has = (node: unknown, label: string): boolean => (typeof node === 'string' ? node === label : Array.isArray(node) ? node.some((child) => has(child, label)) : !!node && typeof node === 'object' && 'props' in node ? has((node as { props: { children?: unknown } }).props.children, label) : false)
const row = (label: string) => mockRipple.mock.calls.map((call) => call[0] as Pressable).findLast((props) => props.accessibilityRole === 'radio' && has(props.children, label))

beforeEach(() => {
  jest.clearAllMocks()
})

it('names itself on the trigger: caption, what it comes to, and a hidden line for each width it can take', async () => {
  await act(async () => show({ host: makeHost(null) }))
  expect(texts()).toEqual(expect.arrayContaining(['CPUS', '1 · EASY', 'NONE', '2 · MEDIUM']))
  expect(pressable('CPUS, 1 · EASY')).toBeDefined()
})

it('draws the segments under their heading and the rows under theirs, each row with its detail', async () => {
  await act(async () => show())
  const drawn = texts()
  expect(drawn).toEqual(expect.arrayContaining(['CPUs', 'None', '1', '2', 'Level', 'Easy', 'Garter', 'Medium', 'Rattler', 'Hard', 'King Cobra']))
  expect(drawn.indexOf('CPUs')).toBeLessThan(drawn.indexOf('None'))
  expect(drawn.indexOf('None')).toBeLessThan(drawn.indexOf('Level'))
  expect(pressable('1 CPU')?.accessibilityState?.selected).toBe(true)
  expect(pressable('2 CPUs')?.accessibilityState?.selected).toBe(false)
})

it('fills only the picked choice, as a picked row is filled, with no outline or lines between them', async () => {
  await act(async () => show())
  const style = (label: string) => StyleSheet.flatten(pressable(label)?.style)
  expect(style('1 CPU')?.backgroundColor).toBe('#123456')
  expect(style('1 CPU')?.borderRadius).toBe((StyleSheet.flatten(row('Easy')?.style) as ViewStyle).borderRadius)
  for (const label of ['None', '2 CPUs']) {
    expect(style(label)?.backgroundColor).toBeUndefined()
    expect(style(label)?.borderLeftWidth).toBeUndefined()
  }
})

it('picks a segment or a row and leaves the menu open', async () => {
  const host = makeHost(ID)
  const segments = SEGMENTS()
  const section = SECTION()
  await act(async () => show({ host, segments: [segments], section }))
  pressable('2 CPUs')?.onPress?.()
  expect(segments.onChange).toHaveBeenCalledWith('2')
  row('Hard')?.onPress?.()
  expect(section.onChange).toHaveBeenCalledWith('hard')
  expect(host.close).not.toHaveBeenCalled()
})

it('reads its rows as one set of radios under their heading, each with its detail, and says whether it is open', async () => {
  await act(async () => show())
  expect(pressable('CPUS, 1 · EASY')).toMatchObject({ accessibilityRole: 'button', 'aria-expanded': true })
  expect(pressable('Easy, Garter')).toMatchObject({ accessibilityRole: 'radio', 'aria-checked': true })
  expect(pressable('Medium, Rattler')).toMatchObject({ accessibilityRole: 'radio', 'aria-checked': false })
  const groups = (View as unknown as jest.Mock).mock.calls.map(([props]) => props as Pressable).filter((props) => props.accessibilityRole === 'radiogroup')
  expect(groups.map((props) => props.accessibilityLabel)).toEqual(['CPUs', 'Level'])
})

it('keeps a disabled section in place, its rows off', async () => {
  await act(async () => show({ section: SECTION({ disabled: true }) }))
  expect(texts()).toEqual(expect.arrayContaining(['Level', 'Easy', 'Medium', 'Hard']))
  expect(row('Medium')?.disabled).toBe(true)
})

// Jay, 2026-12-14: the shell's LEVEL with no CPUs kept the picked level's strong fill under faded text.
it("fades a disabled section's picked row whole, its fill with its text", async () => {
  await act(async () => show({ section: SECTION({ disabled: true }) }))
  expect(StyleSheet.flatten(row('Easy')?.style)).toMatchObject({ backgroundColor: '#123456', opacity: 0.35 })
  expect(StyleSheet.flatten(row('Medium')?.style)).toMatchObject({ opacity: 0.35 })
})

it("leaves an enabled section's rows at full strength", async () => {
  await act(async () => show())
  expect(StyleSheet.flatten(row('Easy')?.style)).toMatchObject({ backgroundColor: '#123456' })
  expect(StyleSheet.flatten(row('Easy')?.style)?.opacity).toBeUndefined()
})

it('leaves out the segments when there are none', async () => {
  await act(async () => render(<SegmentedPicker id={ID} host={makeHost(ID)} section={SECTION()} label='Easy' color='#123456' dark icon='robot' />))
  expect(texts()).not.toContain('CPUs')
  expect(texts()).toContain('Level')
})

it('sizes its popover from the heading, the segments and the rows', () => {
  const both = getSegmentedPickerContentSize([SEGMENTS()], SECTION())
  const levelOnly = getSegmentedPickerContentSize(undefined, SECTION())
  const countOnly = getSegmentedPickerContentSize([SEGMENTS()])
  expect(both.width).toBe(240)
  // The segments' heading and row (24 + 36) on top of the level's heading and rows, with no divider between.
  expect(both.height - levelOnly.height).toBe(24 + 36)
  expect(both.height - countOnly.height).toBe(24 + 3 * 36)
  // A second row, and a note under it
  expect(getSegmentedPickerContentSize([SEGMENTS(), SEGMENTS({ heading: 'People', note: 'Why' })]).height - countOnly.height).toBe(24 + 36 + 20)
})

it('draws each row under its heading, and a count that cannot be picked faded and off, with its note', async () => {
  const people = SEGMENTS({
    heading: 'People',
    options: [
      { value: '1', label: '1' },
      { value: '2', label: '2' },
      { value: '3', label: '3', accessibilityLabel: '3 people', disabled: true }
    ],
    value: '1',
    note: '3 or 4 players need a bigger screen'
  })
  await act(async () => show({ segments: [people, SEGMENTS()] }))
  const drawn = texts()
  expect(drawn.indexOf('People')).toBeLessThan(drawn.indexOf('3 or 4 players need a bigger screen'))
  expect(drawn.indexOf('3 or 4 players need a bigger screen')).toBeLessThan(drawn.indexOf('CPUs'))
  expect(pressable('3 people')?.disabled).toBe(true)
  // Smaller before it's cut: on an Android phone its end was missing (DuelTastic, 2027-01-01).
  expect((Text as unknown as jest.Mock).mock.calls.map(([props]) => props).find((props) => props.children === '3 or 4 players need a bigger screen')).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true })
  expect(pressable('3 people')?.accessibilityState).toMatchObject({ disabled: true })
  // Faded whole, as a picked one would be with its fill
  expect(StyleSheet.flatten(pressable('3 people')?.style)).toMatchObject({ opacity: 0.35 })
  expect(StyleSheet.flatten(pressable('1')?.style)?.opacity).toBeUndefined()
})

// Jay, 2026-12-12: the shell's PEOPLE row keeps the menu open while the page lays out again around the button.
it('places the menu again once the page has settled after a relayoutKey change, and at once while closed', () => {
  jest.useFakeTimers()
  const measuring = () => (useAutoAlign as jest.Mock).mock.lastCall![0] as boolean
  const picker = (host: PopoverHost, relayoutKey: number) => <SegmentedPicker id={ID} host={host} segments={[SEGMENTS()]} label='1' sizingLabels={[]} color='#123456' dark icon='account-multiple' relayoutKey={relayoutKey} />
  const { rerender } = render(picker(makeHost(ID), 1))
  expect(measuring()).toBe(true)

  mockText.mockClear()
  rerender(picker(makeHost(ID), 2))
  // Still showing, where it was, while the page moves
  expect(measuring()).toBe(false)
  expect(texts()).toContain('CPUs')
  act(() => jest.advanceTimersByTime(RELAYOUT_SETTLE_MS - 1))
  expect(measuring()).toBe(false)
  // Then the open edge useAutoAlign measures on
  act(() => jest.advanceTimersByTime(1))
  expect(measuring()).toBe(true)

  // Closed, a change waits for nothing: the next open measures at once
  rerender(picker(makeHost(null), 3))
  rerender(picker(makeHost(ID), 3))
  expect(measuring()).toBe(true)
  jest.useRealTimers()
})

// Jay, 2026-12-12: the shell's Players button rings its chip with the game's seats, and says the CPUs' level.
it('draws a ring in place of the plain one and says what it shows after the label', () => {
  const mockRing = jest.fn(() => null)
  const Ring = mockRing as unknown as () => null
  render(<SegmentedPicker id={ID} host={makeHost(null)} segments={[SEGMENTS()]} label='1 + 2 CPUs' caption='Players' sizingLabels={[]} color='#123456' dark icon='account-multiple' ring={<Ring />} accessibilityDetail='Medium' />)
  expect(mockRing).toHaveBeenCalled()
  expect(pressable('PLAYERS, 1 + 2 CPUS, Medium')).toBeDefined()

  mockRing.mockClear()
  render(<SegmentedPicker id={ID} host={makeHost(null)} segments={[SEGMENTS()]} label='1' caption='Players' sizingLabels={[]} color='#123456' dark icon='account-multiple' />)
  expect(mockRing).not.toHaveBeenCalled()
  expect(pressable('PLAYERS, 1')).toBeDefined()
})

// Jay, 2026-12-12: the ring sat 2pt low with its bottom cut off. Absolute insets start inside the chip's border, so
// the slot has to reach past it to be 2pt past the chip on every side, centered on it.
it("gives a ring a square 2pt past the chip on every side, centered on the chip's glyph", () => {
  const ring = <View testID='ring' />
  render(<SegmentedPicker id={ID} host={makeHost(null)} segments={[SEGMENTS()]} label='1' caption='Players' sizingLabels={[]} color='#123456' dark icon='account-multiple' ring={ring} />)
  type Props = { children?: unknown; style?: StyleProp<ViewStyle> }
  const views = (View as unknown as jest.Mock).mock.calls.map((call) => call[0] as Props)
  const holds = (props: Props) => props.children === ring
  const slotProps = views.find(holds)!
  const chipProps = views.find((props) => Array.isArray(props.children) && props.children.some((child) => !!child && typeof child === 'object' && holds((child as { props: Props }).props)))!
  const slot = StyleSheet.flatten(slotProps.style) as { position: string; top: number; right: number; bottom: number; left: number }
  const chip = StyleSheet.flatten(chipProps.style) as { width: number; height: number; borderWidth: number }
  expect(slot.position).toBe('absolute')
  // The same on every side, so centered on the chip
  expect([slot.top, slot.right, slot.bottom, slot.left]).toEqual([slot.top, slot.top, slot.top, slot.top])
  // The chip's outer size, less its border (where the insets start), less the insets: 2pt past it on every side
  expect(chip.width - 2 * chip.borderWidth - slot.left - slot.right).toBe(chip.width + 4)
  expect(chip.height - 2 * chip.borderWidth - slot.top - slot.bottom).toBe(chip.height + 4)
})

// Jay, 2026-12-12, "Yes, match them": the glyph is in the text color, as a dial's is, and only the ring carries color;
// beside hud's dials (the shell's two-seat page) the chip, its glyph and the pill around it take the size given.
describe('the chip', () => {
  type Props = { children?: unknown; style?: StyleProp<ViewStyle> }
  const glyph = () => (Icon as unknown as jest.Mock).mock.calls.map((call) => call[0] as { source: string; size: number; color: string }).findLast((props) => props.source === 'account-multiple')!
  const chipStyle = () => {
    const views = (View as unknown as jest.Mock).mock.calls.map((call) => call[0] as Props)
    return StyleSheet.flatten(views.findLast((props) => StyleSheet.flatten(props.style)?.borderWidth === 2)!.style) as { width: number; height: number; borderRadius: number; borderColor?: string; marginRight?: number }
  }
  beforeEach(() => {
    ;(Icon as unknown as jest.Mock).mockClear()
    ;(View as unknown as jest.Mock).mockClear()
  })

  it.each([
    ['dark', true, '#FFFFFF'],
    ['light', false, '#000000']
  ])('draws its glyph in the text color on %s, its plain ring in the color', (_, dark, fg) => {
    render(<SegmentedPicker id={ID} host={makeHost(null)} segments={[SEGMENTS()]} label='1' caption='Players' sizingLabels={[]} color='#123456' dark={dark} icon='account-multiple' />)
    expect(glyph().color).toBe(fg)
    expect(chipStyle().borderColor).toBe('#123456')
  })

  it("is the pill's 32pt, its glyph 60% of it, unless it's given a size", () => {
    render(<SegmentedPicker id={ID} host={makeHost(null)} segments={[SEGMENTS()]} label='1' caption='Players' sizingLabels={[]} color='#123456' dark icon='account-multiple' />)
    expect(chipStyle()).toMatchObject({ width: 32, height: 32 })
    expect(glyph().size).toBeCloseTo(19.2)
    expect(StyleSheet.flatten(pressable('PLAYERS, 1')!.style)?.borderRadius).toBe(22)

    render(<SegmentedPicker id={ID} host={makeHost(null)} segments={[SEGMENTS()]} label='1' caption='Players' sizingLabels={[]} color='#123456' dark icon='account-multiple' chipSize={44} iconSize={22} />)
    expect(chipStyle()).toMatchObject({ width: 44, height: 44, borderRadius: 22 })
    expect(glyph().size).toBe(22)
    // The pill grows to hold it, padded and rounded the same
    expect(StyleSheet.flatten(pressable('PLAYERS, 1')!.style)?.borderRadius).toBe(28)
  })

  // Jay, 2026-12-12, "the padding here is not the same": the shell sets its ring as far from PLAYERS as hud's dial rows
  // set a dial from its label
  it("sits the pill's 8pt from the text, or the gap given", () => {
    const rowGap = () => {
      const views = (View as unknown as jest.Mock).mock.calls.map((call) => call[0] as Props)
      const row = views.findLast((props) => Array.isArray(props.children) && props.children.some((child) => !!child && typeof child === 'object' && StyleSheet.flatten((child as { props: Props }).props?.style)?.borderWidth === 2))!
      return StyleSheet.flatten(row.style)?.gap as number
    }
    render(<SegmentedPicker id={ID} host={makeHost(null)} segments={[SEGMENTS()]} label='1' caption='Players' sizingLabels={[]} color='#123456' dark icon='account-multiple' />)
    expect(rowGap()).toBe(8)
    expect(chipStyle().marginRight).toBeUndefined()

    render(<SegmentedPicker id={ID} host={makeHost(null)} segments={[SEGMENTS()]} label='1' caption='Players' sizingLabels={[]} color='#123456' dark icon='account-multiple' chipSize={44} chipGap={12} />)
    // The row's 8 and the chip's own 4: 12 from the text, the chevron still 8 from it
    expect(rowGap() + chipStyle().marginRight!).toBe(12)
    expect(rowGap()).toBe(8)
  })
})

// The rows took the chip's glyph when they had none of their own, so CardTastic's levels, which have no icons, each
// showed the people glyph of the shell's Players button beside them (Jay, 2026-12-12). A row draws only its own.
it("draws a row's own icon and none of the chip's", async () => {
  const mockIcon = Icon as unknown as jest.Mock
  const sources = () => mockIcon.mock.calls.map((call) => (call[0] as { source?: string }).source)
  await act(async () => show({ section: SECTION() }))
  expect(sources().filter((source) => source === 'robot')).toHaveLength(1)

  mockIcon.mockClear()
  const options = [
    { value: 'easy', label: 'Easy', icon: 'emoticon-happy-outline' },
    { value: 'hard', label: 'Hard' }
  ]
  await act(async () => show({ section: SECTION({ options }) }))
  expect(sources()).toContain('emoticon-happy-outline')
  expect(sources().filter((source) => source === 'robot')).toHaveLength(1)
})

it("draws the chip's glyph in the text color, or the one that reads on what the ring puts under it", async () => {
  const glyph = () => (Icon as unknown as jest.Mock).mock.calls.map(([props]) => props as { source: string; color: string }).findLast(({ source }) => source === 'robot')?.color
  const picker = (iconColor?: string) => <SegmentedPicker id={ID} host={makeHost(null)} label='1' color='#123456' dark={false} icon='robot' ring={null} iconColor={iconColor} />
  const { rerender } = render(picker())
  expect(glyph()).toBe('#000000')
  rerender(picker('#FFF8EC'))
  expect(glyph()).toBe('#FFF8EC')
})
