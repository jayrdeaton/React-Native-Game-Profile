// A colored label's contrast with what it's drawn on: WCAG's 4.5:1 for text.
export const TEXT_CONTRAST = 4.5

type Rgb = [number, number, number]

const parseHex = (color: string): Rgb | null => {
  const hex = color.trim().replace(/^#/, '')
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex.slice(0, 6)
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16)) as Rgb
}

const toHex = (rgb: Rgb) => `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`.toUpperCase()

const linear = (value: number) => {
  const channel = value / 255
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)

const contrast = (a: Rgb, b: Rgb) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (lighter + 0.05) / (darker + 0.05)
}

// The color's hue and saturation at another HSL lightness (0 to 1), as auto-paper's getTonalColor does.
const atLightness = ([r, g, b]: Rgb, lightness: number): Rgb => {
  const [red, green, blue] = [r / 255, g / 255, b / 255]
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  let hue = 0
  if (delta !== 0) {
    if (max === red) hue = ((green - blue) / delta) % 6
    else if (max === green) hue = (blue - red) / delta + 2
    else hue = (red - green) / delta + 4
    hue = (hue * 60 + 360) % 360
  }
  const own = (max + min) / 2
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * own - 1))
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
  const second = chroma * (1 - Math.abs(((hue / 60) % 2) - 1))
  const offset = lightness - chroma / 2
  const sector = Math.floor(hue / 60)
  const [r1, g1, b1] = [
    [chroma, second, 0],
    [second, chroma, 0],
    [0, chroma, second],
    [0, second, chroma],
    [second, 0, chroma],
    [chroma, 0, second]
  ][sector % 6]
  return [(r1 + offset) * 255, (g1 + offset) * 255, (b1 + offset) * 255]
}

const lightnessOf = ([r, g, b]: Rgb) => (Math.max(r, g, b) + Math.min(r, g, b)) / 510

// `color` as given where it reads on `background` (TEXT_CONTRAST), else the nearest lightness of its hue and
// saturation that does, lighter on a dark background and darker on a light one. For a label in a color the theme
// picks for a fill: the Remove row's danger red (auto-paper's #B00020, the remove confirm's button) reads at 7.3:1
// on the light menu's white but only 2.9:1 on the dark menu's black, where it comes out a brighter red. Anything
// that isn't a hex color comes back unchanged.
export function readableOn(color: string, background: string): string {
  const ink = parseHex(color)
  const paper = parseHex(background)
  if (!ink || !paper) return color
  if (contrast(ink, paper) >= TEXT_CONTRAST) return color
  const step = luminance(paper) < 0.18 ? 0.005 : -0.005
  for (let lightness = lightnessOf(ink) + step; lightness >= 0 && lightness <= 1; lightness += step) {
    const shade = atLightness(ink, lightness)
    if (contrast(shade, paper) >= TEXT_CONTRAST) return toHex(shade)
  }
  return step > 0 ? '#FFFFFF' : '#000000'
}

export const contrastRatio = (a: string, b: string): number => {
  const first = parseHex(a)
  const second = parseHex(b)
  return first && second ? contrast(first, second) : 1
}
