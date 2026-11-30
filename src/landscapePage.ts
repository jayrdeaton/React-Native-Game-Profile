import { type EdgeInsets } from 'react-native-safe-area-context'

// The page a screen is in a window wider than tall, as @tastic/hud's BaseStatsScreen draws it (0.41.0): no header band (on a phone
// held sideways it kept a sixth of the height whatever was scrolled to), the back arrow in the window's corner where every screen's
// own is, and the page beside it running the window's whole height, the title its first line. The numbers are hud's, so the arrow
// and the title hold still between the Stats, Profiles and Edit Profile screens.

// A page's padding from the edges of its column.
export const CONTENT_SIDE = 20
// What the page keeps clear of beside it: the arrow's 8pt from the edge, its 40pt box in Paper's 6pt margins. The same on both
// sides, so the page is centered.
export const BACK_GUTTER = 60
// The same for a page with Done in the other corner (Edit Profile): its label, its own margins and 8pt from the edge.
export const DONE_GUTTER = 92
// The page's first line is the arrow's: its box's height, 8pt and that margin down.
export const FIRST_LINE_TOP = 14
export const FIRST_LINE_HEIGHT = 40

/** A landscape page's side padding: clear of the corners, and no wider than `maxContentWidth` where one is given. */
export function landscapeSide(windowWidth: number, insets: Pick<EdgeInsets, 'left' | 'right'>, gutter: number, maxContentWidth?: number): number {
  return Math.max(gutter + Math.max(insets.left, insets.right), maxContentWidth === undefined ? 0 : (windowWidth - maxContentWidth) / 2 + CONTENT_SIDE)
}
