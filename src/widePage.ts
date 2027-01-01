import { useCallback, useState } from 'react'
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native'
import { type EdgeInsets } from 'react-native-safe-area-context'

// The page a screen is in a wide window, as @rific/dialogs' Page draws it: no header band (on a phone held sideways it kept a sixth
// of the height whatever was scrolled to), the back arrow in the window's corner where every screen's own is, and the page beside it
// running the window's whole height, the title its first line. The numbers and the rule for what's wide are Page's, so the arrow and
// the title hold still between the Stats, Profiles and Edit Profile screens: change them together.

// A page's padding from the edges of its column.
export const CONTENT_SIDE = 20
// What the page keeps clear of beside it: the arrow's 8pt from the edge, its 40pt box in Paper's 6pt margins. The same on both
// sides, so the page is centered, and clear of Edit Profile's Done, a button of the same size in the other corner.
export const BACK_GUTTER = 60
// The page's first line is the arrow's: its box's height, 8pt and that margin down.
export const FIRST_LINE_TOP = 14
export const FIRST_LINE_HEIGHT = 40

interface Room {
  width: number
  height: number
}

/** The room a page has, and the onLayout to put on its outer box: the window's, or the page's own where its host puts it in a column
 *  narrower than that. Sized from the window alone, a page in HexFleet's 720 column kept so much clear at each side of a 1440 window
 *  that its fields were a letter wide (2027-01-01). A page that fills the window goes by the window. @rific/dialogs' Page has the same
 *  hook: change them together. */
export function useRoom(): { room: Room; onLayout: (e: LayoutChangeEvent) => void } {
  const window = useWindowDimensions()
  const [page, setPage] = useState<Room | null>(null)
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout
    // A hidden screen can report no size at all.
    if (width > 0 && height > 0) setPage((was) => (was?.width === width && was.height === height ? was : { width, height }))
  }, [])
  // Compared here and not as the page is measured: a browser's window growing measures the page before it says its own new size, and a
  // column that had just filled the old one was never measured again. A point of rounding isn't a column.
  return { room: page && page.width < window.width - 1 ? page : window, onLayout }
}

/** Whether a page's room is wide, and its side padding there. Wide is wider than tall, or with room for the corner beside a page
 *  `maxContentWidth` across (padding included): an iPad held upright, whose pages ran its full width until 2027-01-01 (Jay). Upright
 *  on a phone the page has its own padding, past each side's inset, and its header above it. */
export function pageLayout({ width, height }: Room, insets: Pick<EdgeInsets, 'left' | 'right'>, gutter: number, maxContentWidth?: number): { wide: boolean; side: number } {
  const beside = gutter + Math.max(insets.left, insets.right)
  const capped = maxContentWidth === undefined ? 0 : (width - maxContentWidth) / 2 + CONTENT_SIDE
  const wide = width > height || capped >= beside
  return { wide, side: Math.max(wide ? beside : CONTENT_SIDE, capped) }
}
