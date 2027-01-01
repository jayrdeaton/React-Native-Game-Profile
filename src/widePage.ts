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

interface Window {
  width: number
  height: number
}

/** Whether the window is wide, and the page's side padding in it. Wide is wider than tall, or with room for the corner beside a page
 *  `maxContentWidth` across (padding included): an iPad held upright, whose pages ran its full width until 2027-01-01 (Jay). Upright
 *  on a phone the page has its own padding, past each side's inset, and its header above it. */
export function pageLayout({ width, height }: Window, insets: Pick<EdgeInsets, 'left' | 'right'>, gutter: number, maxContentWidth?: number): { wide: boolean; side: number } {
  const beside = gutter + Math.max(insets.left, insets.right)
  const capped = maxContentWidth === undefined ? 0 : (width - maxContentWidth) / 2 + CONTENT_SIDE
  const wide = width > height || capped >= beside
  return { wide, side: Math.max(wide ? beside : CONTENT_SIDE, capped) }
}
