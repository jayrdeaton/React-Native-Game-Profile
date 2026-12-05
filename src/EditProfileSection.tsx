import { useAutoPaperTheme } from '@rific/auto-paper'
import { TouchableRipple } from '@rific/feedback-press'
import { useLettering } from '@tastic/hud/chrome'
import { createContext, type ReactNode, useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import { Icon, Text } from 'react-native-paper'

// The text colors Edit Profile draws in (its fg and fgMuted, the host's or black/white by appearance), for a game's own sections on
// the screen (EditProfileScreen's `sections`), which sit on the host's backdrop rather than on a card.
export interface EditProfileColors {
  fg: string
  fgMuted: string
}

export const EditProfileColorsContext = createContext<EditProfileColors | null>(null)

/** Edit Profile's text colors, for a section a game draws on it. Black and white by appearance outside the screen. */
export function useEditProfileColors(): EditProfileColors {
  const { dark } = useAutoPaperTheme()
  return useContext(EditProfileColorsContext) ?? { fg: dark ? '#FFFFFF' : '#000000', fgMuted: dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }
}

// A heading on Edit Profile, its own (Name, Tag, Color) and a game's (EditProfileSection's): small bold capitals in the muted
// text color, with a game's label lettering (hud's LetteringProvider, the pack's labelStyle in @tastic/shell) laid over them, as
// hud's StatSection and Settings sheet letter their section labels. Without one, nothing changes. Not exported from index.ts.
export function SectionLabel({ color, children }: { color: string; children: string }) {
  const { label: lettering } = useLettering()
  return (
    <Text style={[styles.sectionLabel, { color }, lettering]} accessibilityRole='header'>
      {children.toUpperCase()}
    </Text>
  )
}

/** A labeled section of Edit Profile, as its own Name, Tag and Color are: for a game's sections on the screen. */
export function EditProfileSection({ label, children }: { label: string; children: ReactNode }) {
  const { fgMuted } = useEditProfileColors()
  return (
    <View style={styles.section}>
      <SectionLabel color={fgMuted}>{label}</SectionLabel>
      <View style={styles.rows}>{children}</View>
    </View>
  )
}

export interface EditProfileRowProps {
  icon: string
  label: string
  caption: string
  onPress?: () => void
  disabled?: boolean
  // A toggle's state: a screen reader reads the row as a switch, on or off
  checked?: boolean
  // The badge: on (the theme's tertiary), off (muted), or danger (a destructive row)
  tone?: 'on' | 'off' | 'danger'
  testID?: string
}

/** A row in an Edit Profile section, the Settings sheet's shape (a badge, a label over a caption) in the screen's own colors. */
export function EditProfileRow({ icon, label, caption, onPress, disabled, checked, tone = 'on', testID }: EditProfileRowProps) {
  const { colors } = useAutoPaperTheme()
  const { fg, fgMuted } = useEditProfileColors()
  const badge = tone === 'danger' ? { bg: colors.errorContainer, ink: colors.error } : tone === 'on' ? { bg: colors.tertiaryContainer, ink: colors.tertiary } : { bg: colors.surfaceVariant, ink: colors.onSurfaceVariant }
  return (
    <TouchableRipple onPress={onPress} disabled={disabled || !onPress} style={styles.row} accessibilityRole={checked === undefined ? 'button' : 'switch'} aria-checked={checked} accessibilityLabel={`${label}, ${caption}`} accessibilityState={checked === undefined ? { disabled: disabled || !onPress } : { disabled: disabled || !onPress, checked }} testID={testID}>
      <View style={styles.rowContent}>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Icon source={icon} size={18} color={badge.ink} />
        </View>
        <View style={styles.rowText}>
          <Text variant='bodyLarge' style={{ color: fg }}>
            {label}
          </Text>
          <Text variant='bodySmall' numberOfLines={1} style={{ color: fgMuted }}>
            {caption}
          </Text>
        </View>
      </View>
    </TouchableRipple>
  )
}

// A row's own inset, all round its badge and text, so the press fills a rounded area with room inside
// it (Jay, 2026-12-05, on Favorite: "missing the horizontal padding keeping the label and icon off the
// edge of the pressable area"): the Settings sheet's toggle row's 12pt. Where it sits, the row is pulled
// out by the same (EDIT_ROW_INSET as a negative margin: a section's rows, Edit Profile's Favorite), so
// its badge and text stay in line with the form and only the pressed area reaches past it.
export const EDIT_ROW_INSET = 12

const styles = StyleSheet.create({
  badge: { alignItems: 'center', borderRadius: 10, height: 36, justifyContent: 'center', width: 36 },
  row: { borderRadius: 12, overflow: 'hidden', paddingHorizontal: EDIT_ROW_INSET, paddingVertical: 10 },
  rowContent: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  rowText: { flexShrink: 1 },
  // hud's Settings rows sit 4 apart, pulled out by their inset (EDIT_ROW_INSET)
  rows: { gap: 4, marginHorizontal: -EDIT_ROW_INSET },
  // EditProfile's own: a section's label 8 above its fields
  section: { gap: 8 },
  sectionLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1 }
})
