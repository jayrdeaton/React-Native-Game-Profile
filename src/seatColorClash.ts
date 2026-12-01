// For a party, keeps each later seat off the colors already used by earlier seats, selecting the
// first unused default on a clash. Colors compare case-insensitively. The result is for display,
// not persistence, so profile and guest colors remain unchanged in storage.
export function avoidSeatColorClash(colors: readonly string[], defaults: readonly string[]): string[]
// The two-seat form remains the same for existing loadouts.
export function avoidSeatColorClash(p1Color: string, p2Color: string, defaults: readonly [p1Default: string, p2Default: string]): string
export function avoidSeatColorClash(p1ColorOrColors: string | readonly string[], p2ColorOrDefaults: string | readonly string[], defaults?: readonly [p1Default: string, p2Default: string]): string | string[] {
  'worklet'
  if (typeof p1ColorOrColors === 'string') {
    const p2Color = p2ColorOrDefaults as string
    if (p2Color.toLowerCase() !== p1ColorOrColors.toLowerCase()) return p2Color
    const [p1Default, p2Default] = defaults!
    return p2Color.toLowerCase() === p1Default.toLowerCase() ? p2Default : p1Default
  }

  const resolved: string[] = []
  const used: string[] = []
  for (const color of p1ColorOrColors) {
    const normalized = color.toLowerCase()
    if (!used.includes(normalized)) {
      resolved.push(color)
      used.push(normalized)
      continue
    }
    const replacement = (p2ColorOrDefaults as readonly string[]).find((candidate) => !used.includes(candidate.toLowerCase()))
    resolved.push(replacement ?? color)
    used.push((replacement ?? color).toLowerCase())
  }
  return resolved
}
