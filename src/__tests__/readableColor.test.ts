import { contrastRatio, readableOn, TEXT_CONTRAST } from '../readableColor'

describe('readableOn', () => {
  it('keeps a color that already reads', () => {
    expect(readableOn('#B00020', '#FFFFFF')).toBe('#B00020')
    expect(readableOn('#FFFFFF', '#000000')).toBe('#FFFFFF')
  })

  it('brightens the danger red on black, the least that reads, keeping its hue', () => {
    const shade = readableOn('#B00020', '#000000')
    expect(contrastRatio('#B00020', '#000000')).toBeLessThan(3)
    expect(contrastRatio(shade, '#000000')).toBeGreaterThanOrEqual(TEXT_CONTRAST)
    expect(contrastRatio(shade, '#000000')).toBeLessThan(TEXT_CONTRAST + 0.2)
    // Still a red: all red, a little blue, no green
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(shade.slice(at, at + 2), 16))
    expect(r).toBeGreaterThan(200)
    expect(g).toBe(0)
    expect(b).toBeLessThan(60)
  })

  it('darkens a light color on white', () => {
    const shade = readableOn('#FF8A80', '#FFFFFF')
    expect(contrastRatio(shade, '#FFFFFF')).toBeGreaterThanOrEqual(TEXT_CONTRAST)
    expect(contrastRatio('#FF8A80', '#FFFFFF')).toBeLessThan(TEXT_CONTRAST)
  })

  it('leaves anything but a hex color as given', () => {
    expect(readableOn('red', '#000000')).toBe('red')
    expect(readableOn('#B00020', 'rgb(0,0,0)')).toBe('#B00020')
  })
})
