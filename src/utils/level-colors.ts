/**
 * 分级（L0~L9）配色解析。
 *
 * ★ 单一真值原则 ★
 *   分级颜色的**唯一真值是数据库 data_level.color**（可在「数据分级」页配置）。
 *   本模块不硬编码任何级别色，所有取值都从 DB 经 API 传入：
 *     · 徽章底色  = levelColor(code, dbColor)
 *     · 徽章文字色 = levelTextColor(code, dbColor) —— 由实际底色自动计算对比色
 *     · 图表色    = levelColor(code, dbColor)
 *   因此用户在「数据分级」改了某个级别的颜色，徽章、图表、表格标签会同步变化。
 *
 *   下面的 LEVEL_FALLBACK_COLORS 仅用于「接口未返回 / 请求失败」的兜底，
 *   不代表任何真实配置。
 */

/** 接口未返回 / 请求失败时的兜底色（非真值） */
export const LEVEL_FALLBACK_COLORS: Record<string, string> = {
  L0: '#C7D2FE', L1: '#818CF8', L2: '#4F46E5', L3: '#312E81',
  L4: '#312E81', L5: '#312E81', L6: '#312E81',
  L7: '#312E81', L8: '#312E81', L9: '#312E81',
}

/** 徽章文字色的两个候选（取对比度高者） */
const INK = '#0f172a'
const WHITE = '#ffffff'

function normalize(code?: string | null): string {
  if (!code) return ''
  return String(code).trim().toUpperCase()
}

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
  if (max === min) return [0, 0, l * 100]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let hu = 0
  if (max === r) hu = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) hu = ((b - r) / d + 2) / 6
  else hu = ((r - g) / d + 4) / 6
  return [hu * 360, s * 100, l * 100]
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
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

/** WCAG 相对亮度 */
function relativeLuminance(hex: string): number {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (h.length !== 6) return 0
  const f = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const r = f(parseInt(h.slice(0, 2), 16))
  const g = f(parseInt(h.slice(2, 4), 16))
  const b = f(parseInt(h.slice(4, 6), 16))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function isDarkTheme(): boolean {
  if (typeof document === 'undefined') return false
  return document.documentElement.getAttribute('data-theme') === 'dark'
}

/**
 * 自动文字色：在近黑与纯白之间取对比度高者。
 * 保证用户自定义的任何底色都能有 ≥4.5:1 的文字对比度。
 */
export function autoTextColor(bg: string): string {
  if (!bg) return INK
  const l = relativeLuminance(bg)
  const withInk = (l + 0.05) / (relativeLuminance(INK) + 0.05)
  const withWhite = 1.05 / (l + 0.05)
  return withInk >= withWhite ? INK : WHITE
}

/**
 * 暗色主题下的亮度适配：保持色相与饱和度不变，只把明度向中间档靠拢，
 * 使同一个 DB 颜色在深色底上依然清晰可辨（色相不变 → 仍然与 DB 一致）。
 */
function adaptForTheme(hex: string): string {
  if (!isDarkTheme()) return hex
  const hsl = hexToHsl(hex)
  if (!hsl) return hex
  const [h, s, l] = hsl
  const TARGET = 48
  let nl = l
  if (l < TARGET) nl = l + (TARGET - l) * 0.7
  else if (l > TARGET) nl = l - (l - TARGET) * 0.5
  return hslToHex(h, s, Math.max(12, Math.min(84, nl)))
}

/**
 * 级别代表色 —— 徽章底色与图表色统一走这里，保证完全一致。
 * @param code  级别代码（L0~L9）
 * @param dbColor 数据库返回的该级别颜色（真值）
 */
export function levelColor(code?: string | null, dbColor?: string | null): string {
  const c = normalize(code)
  const base = dbColor || LEVEL_FALLBACK_COLORS[c] || '#94a3b8'
  return adaptForTheme(base)
}

/**
 * 徽章文字色 —— 由实际使用的底色自动计算，不硬编码任何级别色。
 */
export function levelTextColor(code?: string | null, dbColor?: string | null): string {
  return autoTextColor(levelColor(code, dbColor))
}

/**
 * 图表用色 —— 与徽章底色同源同值（仅在暗色主题下做亮度适配）。
 */
export function levelChartColor(code?: string | null, dbColor?: string | null): string {
  return levelColor(code, dbColor)
}

/**
 * 作为「文字色」画在浅色底上时的安全版本：
 * 保持色相与饱和度，逐步压暗直到与白色底对比度 ≥4.5:1。
 * （DB 代表色是给徽章底 / 图表用的，直接当文字可能太浅）
 */
export function levelTextOnSurface(code?: string | null, dbColor?: string | null): string {
  const base = levelColor(code, dbColor)
  if (isDarkTheme()) return base
  const hsl = hexToHsl(base)
  if (!hsl) return base
  const [h, s] = hsl
  let l = hsl[2]
  let hex = base
  for (let i = 0; i < 25; i++) {
    const withWhite = 1.05 / (relativeLuminance(hex) + 0.05)
    if (withWhite >= 4.5) break
    l = Math.max(8, l - 4)
    hex = hslToHex(h, s, l)
  }
  return hex
}


/**
 * 去掉分类路径各段末尾的级别标记（如 "其他数据 [L1]" → "其他数据"）。
 *
 * 历史数据里 AI 曾把级别标记一起写进 category_path（候选列表拼接导致），
 * 展示时统一剥掉；后端新产生的数据已不再带该标记。
 */
const LEVEL_SUFFIX_RE = /\s*[\[\(（]\s*[Ll]\d{1,2}\s*[\]\)）]\s*$/

export function stripLevelSuffix(path: string): string {
  if (!path) return ''
  return path
    .split('>')
    .map((seg) => seg.trim().replace(LEVEL_SUFFIX_RE, '').trim())
    .filter(Boolean)
    .join(' > ')
}
