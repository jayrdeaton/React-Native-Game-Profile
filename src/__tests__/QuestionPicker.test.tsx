import { TouchableRipple } from '@rific/feedback-press'
import type { PopoverHost } from '@tastic/hud/chrome'
import { act, render } from '@testing-library/react'
import { Text } from 'react-native-paper'

import { getOptionPickerContentSize } from '../OptionPicker'
import { getQuestionPickerContentSize, type PickerQuestion, QuestionPicker } from '../QuestionPicker'

// The same stand-ins as OptionPicker.test.tsx.
jest.mock('@rific/auto-paper', () => ({
  getContrastColor: jest.fn((color: string) => `contrast(${color})`),
  defaultColors: Array.from({ length: 20 }, (_, i) => ({ label: `Color ${i}`, value: `#0000${i.toString(16).padStart(2, '0')}` })),
  FadingScrollView: jest.fn((props: { children?: unknown }) => props.children ?? null)
}))
jest.mock('@rific/feedback-press', () => ({ TouchableRipple: jest.fn((props: { children?: unknown }) => props.children ?? null) }))
jest.mock('@tastic/hud/chrome', () => ({
  useLettering: jest.fn(() => ({})),
  PopoverBody: jest.fn((props: { visible?: boolean; children?: unknown }) => (props.visible ? (props.children ?? null) : null)),
  useAutoAlign: jest.fn(() => ({ align: 'center', maxHeight: 400, measured: true, triggerRef: { current: null }, verticalAlign: 'below' }))
}))
jest.mock('../IdentityChip', () => ({ IdentityChip: jest.fn(() => null) }))

const mockRipple = TouchableRipple as unknown as jest.Mock
const mockText = Text as unknown as jest.Mock
const ID = 'p1-opponent'
const makeHost = (openId: string | null) => ({ openId, toggle: jest.fn(), close: jest.fn() }) as PopoverHost & { toggle: jest.Mock; close: jest.Mock }

const counts = (...labels: string[]) => labels.map((label) => ({ value: label, label }))
const QUESTIONS = (over: Partial<Record<'players' | 'cpus' | 'level', Partial<PickerQuestion>>> = {}): PickerQuestion[] => [
  { id: 'players', title: 'Players', icon: 'account', options: counts('1', '2'), value: '1', onChange: jest.fn(), ...over.players },
  { id: 'cpus', title: 'CPUs', icon: 'robot', options: [{ value: '0', label: 'None', disabled: true }, ...counts('1', '2', '3')], value: '2', onChange: jest.fn(), ...over.cpus },
  { id: 'level', title: 'Level', icon: 'gauge', options: counts('Drone', 'Bot', 'Mainframe'), value: 'Bot', onChange: jest.fn(), ...over.level }
]

function show(questions = QUESTIONS(), host = makeHost(ID)) {
  const ui = (h: PopoverHost) => <QuestionPicker id={ID} host={h} questions={questions} label='2 Bots' caption='Against' color='#123456' dark icon='robot' />
  const view = render(ui(host))
  return { host, reopen: () => (view.rerender(ui(makeHost(null))), view.rerender(ui(host))) }
}

// What's drawn now, one string a Text, in order.
const texts = () => mockText.mock.calls.map((call) => (call[0] as { children?: unknown }).children)
const has = (node: unknown, label: string): boolean => (typeof node === 'string' ? node === label : Array.isArray(node) ? node.some((child) => has(child, label)) : !!node && typeof node === 'object' && 'props' in node ? has((node as { props: { children?: unknown } }).props.children, label) : false)
const row = (label: string) => mockRipple.mock.calls.map(([props]) => props as { children?: unknown; disabled?: boolean; onPress: () => void; style?: unknown }).findLast((props) => has(props.children, label))!
// Presses a row, and forgets what was drawn before it.
function press(label: string) {
  const { onPress } = row(label)
  mockText.mockClear()
  mockRipple.mockClear()
  act(() => onPress())
}

beforeEach(() => jest.clearAllMocks())

describe('QuestionPicker', () => {
  it('is the chip button, with what its answers come to under a caption', () => {
    show(QUESTIONS(), makeHost(null))
    expect(texts()).toEqual(['AGAINST', '2 BOTS'])
  })

  it('opens on a row a question, each with its answer', () => {
    show()
    expect(texts().slice(2)).toEqual(['Players', '1', 'CPUs', '2', 'Level', 'Bot'])
  })

  it("says a question's own answer where it has one", () => {
    show(QUESTIONS({ cpus: { answer: 'None' } }))
    expect(texts()).toContain('None')
  })

  it("opens a question's page, and a pick answers it and goes back to the rows, leaving the dropdown open", () => {
    const questions = QUESTIONS()
    const { host } = show(questions)
    press('Level')
    expect(texts().slice(2)).toEqual(['Level', 'Drone', 'Bot', 'Mainframe'])
    press('Mainframe')
    expect(questions[2].onChange).toHaveBeenCalledWith('Mainframe')
    expect(host.close).not.toHaveBeenCalled()
    expect(texts().slice(2)).toEqual(['Players', '1', 'CPUs', '2', 'Level', 'Bot'])
  })

  it('goes back without answering, and always opens on the rows', () => {
    const questions = QUESTIONS()
    const { reopen } = show(questions)
    press('CPUs')
    press('CPUs')
    expect(questions[1].onChange).not.toHaveBeenCalled()
    expect(texts()).toContain('Players')
    press('Level')
    mockText.mockClear()
    reopen()
    expect(texts()).toContain('Players')
  })

  it("fills the picked option, and won't take one that doesn't go with the rest, or ask what there's nothing to ask", () => {
    show(QUESTIONS({ level: { disabled: true } }))
    expect(row('Level').disabled).toBe(true)
    press('CPUs')
    expect(row('None').disabled).toBe(true)
    expect(row('1').disabled).toBeFalsy()
    expect([row('2').style].flat()).toContainEqual({ backgroundColor: '#123456' })
    expect([row('3').style].flat()).not.toContainEqual({ backgroundColor: '#123456' })
  })

  it('is as tall as its rows, or its tallest page', () => {
    expect(getQuestionPickerContentSize(QUESTIONS())).toEqual(getOptionPickerContentSize(5))
    expect(getQuestionPickerContentSize(QUESTIONS().slice(0, 1))).toEqual(getOptionPickerContentSize(3))
  })
})
