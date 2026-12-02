/**
 * 颜色工具：按当前主题适配「业务数据色」。
 *
 * 背景：分级色（data_level.color）等属于业务数据，允许用户在后台自定义，
 * 其取值面向亮色底设计。暗色主题下直接使用会导致对比度不足，
 * 因此在暗色主题下统一提升亮度（保持色相与饱和度），
 * 使其在深色背景上依然清晰可辨。
 */
/** hex → HSL */
function hexToHsl(hex: string): [number, number, number] | null {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (h.length !== 6) return null
  const r = parseInt(h.slice(0, 2), 16) / 255
  const g = parseInt(h.slice(2, 4), 16) / 255
  const b = parseInt(h.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let s = 0
  let hue = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) hue = ((g - b) / d + (g < b ? 6 : 0)) / 6
    else if (max === g) hue = ((b - r) / d + 2) / 6
    else hue = ((r - g) / d + 4) / 6
  }
  return [hue * 360, s * 100, l * 100]
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100
  l /= 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const to = (v: number) =>
    Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

const cache = new Map<string, string>()
const chartCache = new Map<string, string>()

/** 直接读 DOM 上的主题标记，避免与 useTheme 形成循环依赖 */
function isDarkTheme(): boolean {
  if (typeof document === 'undefined') return false
  return document.documentElement.getAttribute('data-theme') === 'dark'
}

/**
 * 图表用色：在主题适配基础上再降饱和、轻微提亮。
 *
 * 分级色（红/橙/青绿）是高饱和语义色，直接铺满图表扇区会非常刺眼、
 * 观感陈旧。这里保持色相不变（红仍是红），只把饱和度降到 ~72%、
 * 亮度略提，得到现代设计常见的「柔和语义色」。
 *
 * 仅用于图表图形；表格徽章仍用原色，避免白字对比度下降。
 */
export function chartLevelColor(hex?: string | null): string {
  if (!hex) return ''
  const key = `chart|${hex}`
  const hit = chartCache.get(key)
  if (hit !== undefined) return hit
  const hsl = hexToHsl(hex)
  if (!hsl) return hex
  const [h, s, l] = hsl
  const dark = isDarkTheme()
  const ns = Math.min(100, s * 0.72)
  const nl = dark ? Math.min(70, l + 26) : Math.min(78, l + 6)
  const out = hslToHex(h, ns, nl)
  chartCache.set(key, out)
  return out
}

/**
 * 按当前主题适配颜色：暗色主题下提亮，保证深底可读。
 * @param hex 原始颜色（hex）
 * @returns 适配后的 hex
 */
export function adaptColorForTheme(hex?: string | null): string {
  if (!hex) return ''
  if (!isDarkTheme()) return hex
  const key = hex
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  const hsl = hexToHsl(hex)
  if (!hsl) return hex
  const [h, s, l] = hsl
  // 提升亮度并轻微提升饱和度，保持色相不变
  const nl = Math.min(72, l + 26)
  const ns = Math.min(100, s + 6)
  const out = hslToHex(h, ns, nl)
  cache.set(key, out)
  return out
}

/** 主题切换时清空缓存 */
export function clearColorAdaptCache(): void {
  cache.clear()
  chartCache.clear()
}
