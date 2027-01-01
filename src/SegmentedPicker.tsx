import { getContrastColor } from '@rific/auto-paper'
import { TouchableRipple } from '@rific/feedback-press'
import type { PopoverHost } from '@tastic/hud/chrome'
import { useMenuLook } from '@tastic/hud/chrome'
import type { ReactNode } from 'react'
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { Text } from 'react-native-paper'

import type { OptionPickerOption } from './OptionPicker'
import { HEADING_HEIGHT, IconRow, MENU_BORDER_WIDTH, MenuHeading, pickerListSize, PickerMenu, pickerMenuStyles, type PickerTriggerText, type ProfilePickerAlignResult, type ProfilePickerContentSize, ROW_HEIGHT } from './PickerMenu'

// A little wider than the other pickers' 220pt menus: a row holds a level and the game's own name for it.
const SEGMENTED_POPOVER_WIDTH = 240
// The choices are as tall as a row, and the picked one is filled as a picked row is (pickerMenuStyles.row):
// no outline around them and no lines between (Jay, 2026-12-11: the menu read busy).
const SEGMENTS_ROW_HEIGHT = ROW_HEIGHT
const SEGMENT_GAP = 4
// A row's note, one small line under its choices (why some are off).
const NOTE_HEIGHT = 20

// A few small numbers picked on one line (how many people, how many CPUs): its heading over a row of plain
// choices, one picked. One that can't be picked here is faded and off (`disabled`), with `note` under the row
// saying why ("3 or 4 players need a bigger screen").
export interface PickerSegments {
  heading: string
  options: readonly { value: string; label: string; accessibilityLabel?: string; disabled?: boolean }[]
  value: string
  onChange: (value: string) => void
  note?: string
}

// The rows under the segments, under a heading of their own, one picked (the CPUs' level). Rows as
// OptionPicker's, without groups, each with its `detail` at its end (the game's own name for a level).
export interface PickerSection {
  heading: string
  options: readonly OptionPickerOption<string>[]
  value: string
  onChange: (value: string) => void
  // Faded and not pickable, kept in its place so nothing in the menu moves (the level while there's no CPU).
  disabled?: boolean
}

// The popover's content footprint, as getOptionPickerContentSize: each row of segments under its heading (and its
// note), then the section's heading and rows.
export function getSegmentedPickerContentSize(segments: readonly Pick<PickerSegments, 'note'>[] = [], section?: Pick<PickerSection, 'options'>): ProfilePickerContentSize {
  const segmentsHeight = segments.reduce((sum, row) => sum + HEADING_HEIGHT + SEGMENTS_ROW_HEIGHT + (row.note ? NOTE_HEIGHT : 0), 0)
  const sectionHeight = section ? HEADING_HEIGHT + section.options.length * ROW_HEIGHT : 0
  return pickerListSize(segmentsHeight + sectionHeight, undefined, SEGMENTED_POPOVER_WIDTH)
}

interface SegmentedPickerProps {
  // The popover id this trigger toggles on `host`.
  id: string
  host: PopoverHost
  // Rows of segments, top to bottom, then the section.
  segments?: readonly PickerSegments[]
  section?: PickerSection
  // What the pill says it all comes to ("1 · Easy"), uppercased.
  label: string
  // Every label a pick can bring, so the pill keeps one width as they change (PickerMenu's `sizingLabels`).
  sizingLabels?: readonly PickerTriggerText[]
  caption?: string
  // The chip's ring and glyph, the menu's border and caret, and a picked segment's or row's fill.
  color: string
  dark: boolean
  // The chip's glyph, drawn in the text color in a ring of `color` (an outlined chip: no one's own color; only the
  // ring carries color, as a dial's does).
  icon: string
  // The chip's size (32 by default, the pill's) and its glyph's (60% of the chip), for a button drawn beside hud's
  // dials at their size (the shell's Players button on its two-seat page). The pill grows to hold it.
  chipSize?: number
  iconSize?: number
  // The glyph's color, where `ring` puts something of its own under it (a game's own dial, hud's DialFaceProvider).
  iconColor?: string
  // How far the chip sits from the label and caption (8 by default): the shell's Players button gives the gap that puts
  // its ring as far from PLAYERS as hud's dial rows put a dial from its label.
  chipGap?: number
  // See ProfilePicker's own props of the same names.
  align?: 'left' | 'right' | 'center'
  alignOverride?: ProfilePickerAlignResult
  triggerStyle?: StyleProp<ViewStyle>
  // A value that changes when a pick moves the button with its menu open: the menu is placed again for where it
  // landed (PickerMenu's `relayoutKey`).
  relayoutKey?: string | number
  // Drawn over the chip in place of its plain ring, taking no room (the shell's seat ring), and something more the
  // chip shows, said after the label (the CPUs' level), as PickerMenu's `chip.ring` and `accessibilityDetail`.
  ring?: ReactNode
  accessibilityDetail?: string
}

// OptionPicker's chip button over one flat menu (Jay, 2026-12-11: who plays as one button beside player 1): rows
// of segments under their headings, then a list of rows under another, all on the one page, no drill-down. A pick
// leaves the menu open, so everything can be set in one go, even one that moves the button (its `relayoutKey`
// places the menu again where the button lands); a press away closes it.
export function SegmentedPicker({ id, host, segments, section, label, sizingLabels, caption, color, dark, icon, chipSize, iconSize, iconColor, chipGap, align, alignOverride, triggerStyle, relayoutKey, ring, accessibilityDetail }: SegmentedPickerProps) {
  const { fontFamily, text: fg } = useMenuLook({ color, dark, borderWidth: MENU_BORDER_WIDTH })
  return (
    <PickerMenu id={id} host={host} color={color} dark={dark} label={label} caption={caption} sizingLabels={sizingLabels} chip={{ icon, outlined: true, ring, size: chipSize, iconSize, iconColor, gap: chipGap }} contentSize={getSegmentedPickerContentSize(segments, section)} align={align} alignOverride={alignOverride} triggerStyle={triggerStyle} relayoutKey={relayoutKey} accessibilityDetail={accessibilityDetail}>
      {segments?.map((row) => (
        <View key={row.heading}>
          <MenuHeading title={row.heading} fg={fg} fontFamily={fontFamily} />
          <View style={styles.segments} accessibilityRole='radiogroup' accessibilityLabel={row.heading}>
            {row.options.map((option) => {
              const picked = option.value === row.value
              return (
                <TouchableRipple key={option.value} disabled={option.disabled} onPress={() => row.onChange(option.value)} style={[pickerMenuStyles.row, styles.segment, picked && { backgroundColor: color }, option.disabled && pickerMenuStyles.rowDisabled]} accessibilityRole='radio' accessibilityLabel={option.accessibilityLabel ?? option.label} accessibilityState={{ selected: picked, checked: picked, disabled: !!option.disabled }} aria-checked={picked}>
                  <Text style={[styles.segmentLabel, { color: picked ? getContrastColor(color) : fg }]} numberOfLines={1}>
                    {option.label}
                  </Text>
                </TouchableRipple>
              )
            })}
          </View>
          {/* One line in all the width there is, and smaller before it's cut: on an Android phone "3 or 4 need a bigger
          screen" lost its last letters (DuelTastic, 2027-01-01), and with them the reason. */}
          {row.note ? (
            <Text style={[styles.note, { color: fg }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {row.note}
            </Text>
          ) : null}
        </View>
      ))}
      {section && (
        <>
          <View style={section.disabled && pickerMenuStyles.rowDisabled}>
            <MenuHeading title={section.heading} fg={fg} fontFamily={fontFamily} />
          </View>
          {/* A row with no icon of its own draws none: the chip's glyph beside every level read wrong (the people
          glyph beside CardTastic's Easy, Medium and Hard, Jay 2026-12-12) */}
          <View accessibilityRole='radiogroup' accessibilityLabel={section.heading}>
            {section.options.map((option) => (
              <IconRow key={option.value} icon={option.icon} iconColor={option.color} profile={option.profile} label={option.label} detail={option.detail} selected={option.value === section.value} color={color} fg={fg} disabled={section.disabled || option.disabled} onPress={() => section.onChange(option.value)} />
            ))}
          </View>
        </>
      )}
    </PickerMenu>
  )
}

const styles = StyleSheet.create({
  // Under the row, as small and faint as a row's detail.
  note: {
    fontSize: 12,
    height: NOTE_HEIGHT,
    lineHeight: NOTE_HEIGHT,
    opacity: 0.7,
    textAlign: 'center'
  },
  segment: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center'
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: '600'
  },
  // As wide as the rows under them, so a picked choice's fill lines up with a picked row's.
  segments: {
    flexDirection: 'row',
    gap: SEGMENT_GAP,
    height: SEGMENTS_ROW_HEIGHT
  }
})
