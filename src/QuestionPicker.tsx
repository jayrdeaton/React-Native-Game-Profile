import type { PopoverHost } from '@tastic/hud/chrome'
import { useState } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'

import { BackRow, IconRow, pickerContentSize, PickerMenu, type ProfilePickerAlignResult, type ProfilePickerContentSize } from './PickerMenu'

export interface QuestionPickerOption {
  value: string
  label: string
  // An option without its own falls back to its question's.
  icon?: string
  // Faded and not pressable: an answer that doesn't go with the other questions'.
  disabled?: boolean
}

// One of the things a QuestionPicker asks: a row with its answer and a chevron, opening a page of its options.
export interface PickerQuestion {
  id: string
  title: string
  icon: string
  options: readonly QuestionPickerOption[]
  value: string
  onChange: (value: string) => void
  // What its row says it's answered with, where that isn't the picked option's label.
  answer?: string
  // Nothing to ask just now: its row is faded and opens nothing.
  disabled?: boolean
}

// The popover's content footprint, as getOptionPickerContentSize: a row a question, or the tallest of their
// pages (a back row and its options).
export function getQuestionPickerContentSize(questions: readonly Pick<PickerQuestion, 'options'>[]): ProfilePickerContentSize {
  return pickerContentSize(Math.max(questions.length, ...questions.map(({ options }) => options.length + 1)))
}

interface QuestionPickerProps {
  // The popover id this trigger toggles on `host`.
  id: string
  host: PopoverHost
  questions: readonly PickerQuestion[]
  // What the pill says the answers come to, uppercased, under its caption.
  label: string
  caption?: string
  // The seat's live color: the chip, the menu's border and caret, and the picked option's fill.
  color: string
  dark: boolean
  // The chip's glyph.
  icon: string
  // See ProfilePicker's own props of the same names.
  align?: 'left' | 'right' | 'center'
  alignOverride?: ProfilePickerAlignResult
  triggerStyle?: StyleProp<ViewStyle>
}

// OptionPicker's chip button and dropdown for a choice that's really a few small ones (how many players, how
// many CPUs, how hard): a row for each with its answer and a chevron, opening a page of its options as
// ProfilePicker's Color row does. A pick goes back to the rows rather than closing the dropdown, since the next question is
// right there; a press away closes it, and it always opens on the rows.
export function QuestionPicker({ id, host, questions, label, caption, color, dark, icon, align, alignOverride, triggerStyle }: QuestionPickerProps) {
  const fg = dark ? '#FFFFFF' : '#000000'
  const open = host.openId === id

  // The question whose page is showing, back to the rows whenever the dropdown closes
  const [asked, setAsked] = useState<string | null>(null)
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (!open) setAsked(null)
  }
  const question = questions.find((each) => each.id === asked && !each.disabled)

  return (
    <PickerMenu id={id} host={host} color={color} dark={dark} label={label} caption={caption} chip={{ icon }} contentSize={getQuestionPickerContentSize(questions)} align={align} alignOverride={alignOverride} triggerStyle={triggerStyle} pageKey={question?.id}>
      {question ? (
        <>
          <BackRow label={question.title} fg={fg} onPress={() => setAsked(null)} />
          {question.options.map((option) => (
            <IconRow
              key={option.value}
              icon={option.icon ?? question.icon}
              label={option.label}
              selected={option.value === question.value}
              color={color}
              fg={fg}
              disabled={option.disabled}
              onPress={() => {
                question.onChange(option.value)
                setAsked(null)
              }}
            />
          ))}
        </>
      ) : (
        questions.map(({ id: key, title, icon: rowIcon, options, value, answer, disabled }) => <IconRow key={key} icon={rowIcon} label={title} selected={false} color={color} fg={fg} disabled={disabled} trailing='chevron-right' detail={answer ?? options.find((option) => option.value === value)?.label ?? ''} onPress={() => setAsked(key)} />)
      )}
    </PickerMenu>
  )
}
