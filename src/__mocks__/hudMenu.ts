import type { MenuLook, MenuSurface } from '@tastic/hud/chrome'
import type { ReactNode } from 'react'

// @tastic/hud/chrome's menu surface, for the tests that stand in for the whole entry: black or white with a border as hud
// draws it, or the surface a test sets here as a game's MenuSurfaceProvider would.
let surface: MenuSurface | undefined

export const setMenuSurface = (next?: MenuSurface) => {
  surface = next
}

export const useMenuLook = ({ color, dark, borderWidth }: { color: string; dark: boolean; borderWidth: number }): MenuLook => {
  if (surface) {
    const { edgeWidth, fontFamily } = surface
    const { background, text, muted, edge } = surface[dark ? 'dark' : 'light']
    return { background, text, muted, fontFamily, edgeWidth, boxStyle: { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: edgeWidth }, caret: { caretColor: edge, caretBorderColor: edge, caretBorderWidth: borderWidth } }
  }
  const background = dark ? '#000000' : '#FFFFFF'
  return { background, text: dark ? '#FFFFFF' : '#000000', edgeWidth: borderWidth, boxStyle: { backgroundColor: background, borderColor: color }, caret: { caretColor: background, caretBorderColor: color, caretBorderWidth: borderWidth } }
}

export const MenuSurfaceFrame = jest.fn(({ children }: { color: string; dark: boolean; children: ReactNode }) => children)
