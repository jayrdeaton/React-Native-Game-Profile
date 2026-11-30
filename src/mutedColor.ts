// A text color a host gave a screen, muted, for text on the same backdrop: the color at 0.82 (CardTastic's own
// muted text on its felt). Black or white by appearance says
// nothing about a backdrop of the host's own (CardTastic's felt is dark in light mode too, where black at half read as nothing).
// Hex only; any other color is used as it is.
const MUTED_ALPHA = 'D1'

export function mutedColor(color: string): string {
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color)
  if (short)
    return `#${short
      .slice(1)
      .map((digit) => digit + digit)
      .join('')}${MUTED_ALPHA}`
  return /^#[0-9a-f]{6}$/i.test(color) ? `${color}${MUTED_ALPHA}` : color
}
