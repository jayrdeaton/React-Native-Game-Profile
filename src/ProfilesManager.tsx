import { useAutoPaperTheme } from '@rific/auto-paper'
import { TouchableRipple } from '@rific/feedback-press'
import { FadingScrollView } from '@rific/scroll-view/fading'
import { useLettering } from '@tastic/hud/chrome'
import { ReactNode, useMemo } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Icon, Text } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { NEW_PROFILE_ID } from './EditProfileScreen'
import { groupProfiles, hasFavoritesDivider } from './favorites'
import { BACK_GUTTER, CONTENT_SIDE, FIRST_LINE_HEIGHT, FIRST_LINE_TOP, landscapeSide } from './landscapePage'
import { getOwner } from './owner'
import { ProfileChip } from './ProfileChip'
import { Profile } from './types'

// Shared by the New Profile row's own dashed circle and every profile row's own ProfileChip - one
// size for every circle on this screen, rather than each picking its own.
const CHIP_SIZE = 40

// react-native-paper's own MD3 Text variant names - mirrored locally rather than importing its
// internal VariantProp/MD3TypescaleKey (not exported from the package's public entry point), same
// as @tastic/hud's BaseStatsScreen does for its own identical titleVariant prop.
type MD3TextVariant = 'displayLarge' | 'displayMedium' | 'displaySmall' | 'headlineLarge' | 'headlineMedium' | 'headlineSmall' | 'titleLarge' | 'titleMedium' | 'titleSmall' | 'labelLarge' | 'labelMedium' | 'labelSmall' | 'bodyLarge' | 'bodyMedium' | 'bodySmall'

export interface ProfilesManagerProps {
  profiles: Profile[]
  // Opens a profile's Edit Profile screen: called with its id when its row is tapped, and with
  // NEW_PROFILE_ID for New Profile. The game pushes its edit route (`/profile/<id>`), which renders
  // EditProfileScreen with that id - the same way hud's Settings takes `onShowProfiles`.
  onEdit: (profileId: string) => void
  // Rendered inline, before the "Profiles" title, in the header row (in a landscape window in the
  // corner, beside the page) - a plain rendering slot, not an onBack-style callback: this component
  // doesn't know or care that it's a back button, only that the host wants something shown there.
  // Omit to hide the slot.
  headerLeft?: ReactNode
  // The text color, black/white by appearance when omitted. Same convention as @tastic/hud's
  // BaseStatsScreen fg override, for a caller with its own chrome palette.
  fg?: string
  // 'headlineSmall' (this screen's own default, below), matching BaseStatsScreen's own settled
  // default - this title sits next to a small headerLeft back-button glyph the same way.
  titleVariant?: MD3TextVariant
  // Cap on the roster's width in a landscape window only, centered (the same as BaseStatsScreen's: a
  // host's own capped column would move headerLeft in from the window's corner with the roster).
  // Omit for no cap.
  maxContentWidth?: number
}

type Row = { kind: 'profile'; profile: Profile } | { kind: 'divider' } | { kind: 'new' }

const profileRow = (profile: Profile): Row => ({ kind: 'profile', profile })

// The profile roster: a chip and name per profile, the favorites first and everyone else under a
// hairline (see favorites.ts), New Profile last. A favorite's row ends in a star, a mark and not a
// button: it's set on the profile's own screen, as everything about it is. The device's owner has a crown
// before it (owner.ts), the same kind of mark. Tapping a row
// opens that profile's Edit Profile screen through `onEdit`, which the game wires to its navigation
// (Jay, 2026-11-20: a real screen, with its own transition, address and back gestures; it was a swap
// inside this component for a few hours the same day). No navigation of its own: data in
// (`profiles`), callbacks out, so a host renders it as a routed screen's body inside its own wrapper
// (back button, persistence) - or uses ProfilesScreen, which is that wrapper.
//
// In a landscape window there is no header band, as on hud's BaseStatsScreen (see landscapePage.ts):
// headerLeft stands in the window's corner and the roster beside it runs the window's whole height,
// the title its first line. One element tree either way, so turning the phone remounts no row.
export function ProfilesManager({ profiles, onEdit, headerLeft, fg: fgOverride, titleVariant = 'headlineSmall', maxContentWidth }: ProfilesManagerProps) {
  const { dark } = useAutoPaperTheme()
  const insets = useSafeAreaInsets()
  // The title in the game's own lettering (hud's LetteringProvider: a pack's titleStyle), laid over
  // titleVariant's type, as hud's BaseStatsScreen and the shell's loadout header letter theirs.
  const { title: lettering } = useLettering()
  const fg = fgOverride ?? (dark ? '#FFFFFF' : '#000000')
  const { width, height } = useWindowDimensions()
  const landscape = width > height
  const side = landscape ? landscapeSide(width, insets, headerLeft ? BACK_GUTTER : CONTENT_SIDE, maxContentWidth) : CONTENT_SIDE

  const groups = useMemo(() => groupProfiles(profiles), [profiles])
  const ownerId = getOwner(profiles)?.id
  const rows: Row[] = [...groups.favorites.map(profileRow), ...(hasFavoritesDivider(groups) ? [{ kind: 'divider' } as const] : []), ...groups.others.map(profileRow), { kind: 'new' }]

  const title = (
    <Text variant={titleVariant} style={[styles.title, { color: fg }, lettering]}>
      Profiles
    </Text>
  )

  return (
    <View style={styles.screen}>
      <View style={[styles.header, landscape && styles.corner, { paddingTop: 8 + insets.top, paddingLeft: 8 + insets.left }]} pointerEvents={landscape ? 'box-none' : undefined}>
        {headerLeft}
        {!landscape && title}
      </View>

      {/* The rows fade out at an edge while there is more past it, the same cue as the Settings
      sheet and the Achievements screen (Jay, 2026-10-16: every scrolling screen alike). */}
      <FadingScrollView style={[styles.screen, landscape && { marginTop: insets.top }]} contentContainerStyle={[styles.content, landscape && styles.contentTop, { paddingBottom: 32 + insets.bottom, paddingHorizontal: side }]} showsVerticalScrollIndicator={false}>
        {landscape && <View style={styles.firstLine}>{title}</View>}
        {rows.map((row) => {
          if (row.kind === 'new') {
            return (
              <TouchableRipple key='new' onPress={() => onEdit(NEW_PROFILE_ID)} style={styles.row} accessibilityRole='button'>
                <View style={styles.rowInner}>
                  <View style={[styles.rowChip, styles.newChip, { borderColor: fg }]}>
                    <Icon source='plus' size={20} color={fg} />
                  </View>
                  <Text variant='bodyLarge' style={{ color: fg }}>
                    New Profile
                  </Text>
                </View>
              </TouchableRipple>
            )
          }

          if (row.kind === 'divider') return <View key='divider' style={[styles.divider, { backgroundColor: fg }]} />

          // No delete at rest - tap the row to open its screen, which is the one place delete
          // shows: a deliberate extra step before a destructive action is even reachable, not just
          // before it's confirmed.
          const { profile } = row
          const favorite = profile.favorite === true
          const owner = profile.id === ownerId
          return (
            <TouchableRipple key={profile.id} onPress={() => onEdit(profile.id)} style={styles.row} accessibilityRole='button' accessibilityLabel={[profile.name, owner && 'owner', favorite && 'favorite'].filter(Boolean).join(', ')}>
              <View style={styles.rowInner}>
                <ProfileChip profile={profile} size={CHIP_SIZE} />
                <Text variant='bodyLarge' style={[styles.rowName, { color: fg }]} numberOfLines={1}>
                  {profile.name}
                </Text>
                {owner && <Icon source='crown' size={20} color={fg} />}
                {favorite && <Icon source='star' size={20} color={fg} />}
              </View>
            </TouchableRipple>
          )
        })}
      </FadingScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: 4
  },
  contentTop: {
    paddingTop: FIRST_LINE_TOP
  },
  // Over the page beside it: the header's place in the tree is before the page's.
  corner: {
    left: 0,
    position: 'absolute',
    top: 0,
    zIndex: 1
  },
  // The line between the favorites and everyone else.
  divider: {
    height: 1,
    marginVertical: 8,
    opacity: 0.2
  },
  firstLine: {
    justifyContent: 'center',
    minHeight: FIRST_LINE_HEIGHT
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    paddingBottom: 8
  },
  newChip: {
    backgroundColor: 'transparent',
    borderStyle: 'dashed',
    borderWidth: 2
  },
  row: {
    borderRadius: 8,
    paddingVertical: 8
  },
  rowChip: {
    alignItems: 'center',
    borderRadius: CHIP_SIZE / 2,
    height: CHIP_SIZE,
    justifyContent: 'center',
    width: CHIP_SIZE
  },
  rowInner: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12
  },
  rowName: {
    flex: 1
  },
  screen: {
    flex: 1
  },
  title: {
    flexShrink: 1,
    fontWeight: 'bold'
  }
})
